import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { CreateOrderDto } from '../../dto/create-order.dto';
import { PrismaService } from '../../../prisma/prisma.service'; 
import { StockStatus } from '@prisma/client';
import { EncryptionService } from '../../../admin/utils/encryption/encryption.service';
import { InteractionType } from '@prisma/client';
import { InteractionsService } from '../interactions/interactions.service';
import { MailService } from '../../../mail/mail.service';
import { parseExtendedSettings } from '../../../common/config/system-settings.util';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private encryptionService: EncryptionService,
    // 2. INJECT INTERACTIONS SERVICE VÀO ĐÂY
    private interactionsService: InteractionsService,
    private mailService: MailService,
  ) {}

  // --- TẠO ĐƠN HÀNG ---
  async create(createOrderDto: CreateOrderDto) {
    const { userId, items, totalAmount } = createOrderDto;

    try {
      // Bắt đầu Transaction tạo đơn
      const result = await this.prisma.$transaction(async (tx) => {
        const orderCode = `#ORD-${Date.now().toString().slice(-6)}`;
        
        const orderItemsData: any[] = [];

        for (const item of items) {
          // Check kho (Logic cũ giữ nguyên)
          const availableStock = await tx.stockItem.findMany({
            where: {
              variantId: item.variantId,
              status: StockStatus.AVAILABLE, 
            },
            take: item.quantity, 
          });

          if (availableStock.length < item.quantity) {
            throw new BadRequestException(`Sản phẩm (Variant ID: ${item.variantId}) hiện không đủ hàng.`);
          }

          // Update kho (Logic cũ giữ nguyên)
          const stockIds = availableStock.map(s => s.id);
          await tx.stockItem.updateMany({
            where: { id: { in: stockIds } },
            data: { status: StockStatus.LOCKED } 
          });
          
          // Push data (Logic cũ giữ nguyên)
          orderItemsData.push({
              variantId: item.variantId,
              quantity: item.quantity,
              price: item.price,
              stockItems: {
                  connect: stockIds.map(id => ({ id })) 
              }
          });
        }
          
        // Tạo đơn (Logic cũ giữ nguyên)
        const order = await tx.order.create({
          data: {
            code: orderCode,
            totalAmount: totalAmount,
            status: 'PENDING',
            userId: userId,
            items: {
              create: orderItemsData 
            },
          },
        });

        return {
          message: 'Đặt hàng thành công!',
          orderId: order.id,
          code: orderCode,
        };
      });

      // --- 3. LOGIC MỚI: CỘNG ĐIỂM PURCHASE CHO AI ---
      // Lưu ý: Dùng try-catch riêng để nếu lỗi log điểm cũng không làm lỗi đơn hàng của khách
      this.logPurchaseScore(userId, items).catch(err => 
          console.error("⚠️ Lỗi background log điểm Purchase:", err)
      );

      // --- 4. GỬI EMAIL THÔNG BÁO ĐƠN HÀNG MỚI NẾU ĐƯỢC BẬT TRONG CÀI ĐẶT ---
      this.notifyAdminNewOrder(result.code, totalAmount).catch((err) =>
        console.error('⚠️ Lỗi gửi email thông báo đơn hàng:', err),
      );

      return result;

    } catch (error) {
        console.error("Lỗi tạo đơn hàng (OrdersService):", error);
        
        if (error instanceof BadRequestException) throw error;
        throw new InternalServerErrorException(error.message || "Lỗi Database không xác định");
    }
  }

  // --- HÀM PHỤ TRỢ: Tách ra cho gọn code ---
  private async logPurchaseScore(userId: string, items: any[]) {
      // Chạy song song (Parallel) để tối ưu hiệu năng
      const promises = items.map(async (item) => {
          // Vì item chỉ có variantId, ta cần tìm ra productId gốc
          const variant = await this.prisma.productVariant.findUnique({
              where: { id: item.variantId },
              select: { productId: true }
          });

          if (variant) {
              return this.interactionsService.logInteraction(
                  userId, 
                  variant.productId, 
                  InteractionType.PURCHASE // 10 điểm
              );
          }
      });

      await Promise.all(promises);
      console.log(`AI System: Đã cộng điểm PURCHASE cho User ${userId}`);
  }

  private async notifyAdminNewOrder(orderCode: string, totalAmount: number) {
    const config = await this.prisma.systemConfig.findUnique({ where: { id: 1 } });
    if (config && !config.emailNotification) return;

    const extended = parseExtendedSettings(config?.settingsJson);
    const targetEmail =
      extended.adminNotifyEmail || extended.supportEmail || process.env.EMAIL_SUPPORT;
    if (!targetEmail) return;

    await this.mailService.sendNewOrderNotification(
      targetEmail,
      orderCode,
      totalAmount,
      extended.storeName,
    );
  }

  // --- LẤY LỊCH SỬ ĐƠN HÀNG  ---
  async findByUser(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            stockItems: true, 
            variant: {
              include: { product: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return orders.map(order => ({
      ...order,
      items: order.items.map(item => ({
        ...item,
        stockItems: item.stockItems.map(stock => {
          if (order.status !== 'COMPLETED') { 
             return { ...stock, credential: null }; // Trả về null để Frontend biết đường xử lý
          }
          try {
            return {
              ...stock,
              credential: this.encryptionService.decryptCredential(stock.credential)
            };
          } catch (e) {
            return stock;
          }
        })
      }))
    }));
  }
}