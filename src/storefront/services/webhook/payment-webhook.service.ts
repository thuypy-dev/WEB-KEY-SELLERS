import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { OrderStatus, StockStatus } from '@prisma/client';
import { timingSafeEqual } from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { parseExtendedSettings } from '../../../common/config/system-settings.util';

interface NormalizedTransaction {
  amount: number;
  content: string;
  explicitOrderCode?: string;
}

@Injectable()
export class PaymentWebhookService {
  private readonly logger = new Logger(PaymentWebhookService.name);

  constructor(private readonly prisma: PrismaService) {}

  private extractHeaderToken(
    headers: Record<string, string | string[] | undefined>,
  ): string {
    const authHeader = String(headers['authorization'] || '');
    if (authHeader.toLowerCase().startsWith('apikey ')) {
      return authHeader.slice(7).trim();
    }
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      return authHeader.slice(7).trim();
    }
    const secureToken = headers['secure-token'] || headers['x-webhook-secret'];
    if (Array.isArray(secureToken)) return String(secureToken[0] || '').trim();
    return String(secureToken || '').trim();
  }

  private verifySecret(provided: string, expected: string): boolean {
    if (!provided || !expected) return false;
    const a = Buffer.from(provided, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  private normalizeTransactions(
    payload: Record<string, any>,
  ): NormalizedTransaction[] {
    // 1. Casso format: { error: 0, data: [{ amount, description }] }
    if (Array.isArray(payload?.data)) {
      return payload.data
        .filter((tx) => Number(tx?.amount) > 0)
        .map((tx) => ({
          amount: Number(tx.amount),
          content: String(tx.description || tx.content || ''),
          explicitOrderCode: tx.orderCode ? String(tx.orderCode) : undefined,
        }));
    }

    // 2. SePay format: { transferType: 'in', transferAmount, content, description }
    if (
      payload?.transferType &&
      String(payload.transferType).toLowerCase() !== 'in'
    ) {
      return [];
    }

    const amount = Number(payload?.transferAmount ?? payload?.amount ?? 0);
    if (amount <= 0) return [];

    return [
      {
        amount,
        content: String(payload?.content || payload?.description || ''),
        explicitOrderCode: payload?.orderCode
          ? String(payload.orderCode)
          : undefined,
      },
    ];
  }

  private extractOrderCode(tx: NormalizedTransaction): string | null {
    const source = `${tx.explicitOrderCode || ''} ${tx.content}`.trim();
    const match = source.match(/#?(ORD-\d+)/i);
    if (!match) return null;
    return match[1].toUpperCase();
  }

  async handlePaymentWebhook(
    payload: Record<string, any>,
    headers: Record<string, string | string[] | undefined>,
  ) {
    const config = await this.prisma.systemConfig.findUnique({
      where: { id: 1 },
    });
    const extended = parseExtendedSettings(config?.settingsJson);

    if (!extended.autoPaymentEnabled) {
      return {
        success: false,
        ignored: true,
        message: 'Tự động đối soát thanh toán đang tắt.',
      };
    }

    if (!extended.webhookSecret) {
      throw new UnauthorizedException(
        'Chưa cấu hình Webhook Secret trên hệ thống.',
      );
    }

    const providedToken = this.extractHeaderToken(headers);
    if (!this.verifySecret(providedToken, extended.webhookSecret)) {
      throw new UnauthorizedException('Webhook Secret không hợp lệ.');
    }

    const transactions = this.normalizeTransactions(payload);
    if (transactions.length === 0) {
      return {
        success: true,
        processed: 0,
        message: 'Không có giao dịch tiền vào hợp lệ.',
      };
    }

    const results: Array<{ orderCode: string; status: string }> = [];

    for (const tx of transactions) {
      const bareCode = this.extractOrderCode(tx);
      if (!bareCode) {
        this.logger.warn(
          `Webhook bỏ qua giao dịch không chứa mã đơn: "${tx.content}"`,
        );
        continue;
      }

      const outcome = await this.fulfillOrderByCode(bareCode, tx.amount);
      results.push(outcome);
    }

    return {
      success: true,
      processed: results.length,
      results,
    };
  }

  private async fulfillOrderByCode(bareCode: string, receivedAmount: number) {
    const candidates = [`#${bareCode}`, bareCode];

    return await this.prisma.$transaction(async (prismaTx) => {
      const order = await prismaTx.order.findFirst({
        where: { code: { in: candidates } },
        include: { items: true },
      });

      if (!order) {
        this.logger.warn(`Webhook không tìm thấy đơn hàng ${bareCode}`);
        return { orderCode: bareCode, status: 'NOT_FOUND' };
      }

      if (order.status === OrderStatus.COMPLETED) {
        return { orderCode: order.code, status: 'ALREADY_COMPLETED' };
      }

      if (order.status !== OrderStatus.PENDING) {
        return { orderCode: order.code, status: `SKIPPED_${order.status}` };
      }

      const expectedAmount = Number(order.totalAmount);
      if (receivedAmount < expectedAmount) {
        this.logger.warn(
          `Đơn ${order.code}: nhận ${receivedAmount}đ < cần ${expectedAmount}đ, giữ nguyên PENDING`,
        );
        throw new BadRequestException(
          `Số tiền chuyển khoản (${receivedAmount}) nhỏ hơn giá trị đơn hàng (${expectedAmount}).`,
        );
      }

      const orderItemIds = order.items.map((item) => item.id);
      if (orderItemIds.length > 0) {
        await prismaTx.stockItem.updateMany({
          where: {
            orderItemId: { in: orderItemIds },
            status: StockStatus.LOCKED,
          },
          data: { status: StockStatus.SOLD },
        });
      }

      await prismaTx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.COMPLETED },
      });

      this.logger.log(
        `✅ Auto-fulfilled order ${order.code} (${receivedAmount}đ)`,
      );
      return { orderCode: order.code, status: 'COMPLETED' };
    });
  }
}
