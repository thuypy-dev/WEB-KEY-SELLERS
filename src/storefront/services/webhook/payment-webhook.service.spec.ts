import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { OrderStatus, StockStatus } from '@prisma/client';
import { PaymentWebhookService } from './payment-webhook.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('PaymentWebhookService', () => {
  let service: PaymentWebhookService;
  let prisma: {
    systemConfig: { findUnique: jest.Mock };
    $transaction: jest.Mock;
  };
  let txMock: {
    order: { findFirst: jest.Mock; update: jest.Mock };
    stockItem: { updateMany: jest.Mock };
  };

  const makeSettingsJson = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({
      autoPaymentEnabled: true,
      webhookProvider: 'sepay',
      webhookSecret: 'pdtk_test_secret',
      ...overrides,
    });

  beforeEach(() => {
    txMock = {
      order: {
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      stockItem: {
        updateMany: jest.fn(),
      },
    };
    prisma = {
      systemConfig: {
        findUnique: jest.fn(),
      },
      $transaction: jest.fn(
        async (cb: (tx: typeof txMock) => Promise<unknown>) => cb(txMock),
      ),
    };
    service = new PaymentWebhookService(prisma as unknown as PrismaService);
  });

  it('ignores webhook when autoPaymentEnabled is false', async () => {
    prisma.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      settingsJson: makeSettingsJson({ autoPaymentEnabled: false }),
    });

    const result = await service.handlePaymentWebhook(
      {
        transferType: 'in',
        transferAmount: 100000,
        content: 'PDTKEY ORD-123456',
      },
      { authorization: 'Apikey pdtk_test_secret' },
    );

    expect(result).toEqual({
      success: false,
      ignored: true,
      message: 'Tự động đối soát thanh toán đang tắt.',
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when secret does not match', async () => {
    prisma.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      settingsJson: makeSettingsJson(),
    });

    await expect(
      service.handlePaymentWebhook(
        {
          transferType: 'in',
          transferAmount: 100000,
          content: 'PDTKEY ORD-123456',
        },
        { authorization: 'Apikey wrong_secret' },
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('completes PENDING order and unlocks SOLD stock on valid SePay webhook', async () => {
    prisma.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      settingsJson: makeSettingsJson(),
    });
    txMock.order.findFirst.mockResolvedValue({
      id: 42,
      code: '#ORD-123456',
      status: OrderStatus.PENDING,
      totalAmount: 100000,
      items: [{ id: 101 }, { id: 102 }],
    });
    txMock.stockItem.updateMany.mockResolvedValue({ count: 2 });
    txMock.order.update.mockResolvedValue({
      id: 42,
      status: OrderStatus.COMPLETED,
    });

    const result = await service.handlePaymentWebhook(
      {
        transferType: 'in',
        transferAmount: 100000,
        content: 'PDTKEY ORD-123456',
      },
      { authorization: 'Apikey pdtk_test_secret' },
    );

    expect(txMock.stockItem.updateMany).toHaveBeenCalledWith({
      where: { orderItemId: { in: [101, 102] }, status: StockStatus.LOCKED },
      data: { status: StockStatus.SOLD },
    });
    expect(txMock.order.update).toHaveBeenCalledWith({
      where: { id: 42 },
      data: { status: OrderStatus.COMPLETED },
    });
    expect(result).toEqual({
      success: true,
      processed: 1,
      results: [{ orderCode: '#ORD-123456', status: 'COMPLETED' }],
    });
  });

  it('handles Casso payload format and skips already completed orders idempotently', async () => {
    prisma.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      settingsJson: makeSettingsJson({ webhookProvider: 'casso' }),
    });
    txMock.order.findFirst.mockResolvedValue({
      id: 43,
      code: '#ORD-654321',
      status: OrderStatus.COMPLETED,
      totalAmount: 50000,
      items: [{ id: 103 }],
    });

    const result = await service.handlePaymentWebhook(
      {
        error: 0,
        data: [{ amount: 50000, description: 'Thanh toan #ORD-654321' }],
      },
      { 'secure-token': 'pdtk_test_secret' },
    );

    expect(txMock.order.update).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: true,
      processed: 1,
      results: [{ orderCode: '#ORD-654321', status: 'ALREADY_COMPLETED' }],
    });
  });

  it('throws BadRequestException when received amount is less than order total', async () => {
    prisma.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      settingsJson: makeSettingsJson(),
    });
    txMock.order.findFirst.mockResolvedValue({
      id: 44,
      code: '#ORD-999999',
      status: OrderStatus.PENDING,
      totalAmount: 200000,
      items: [{ id: 104 }],
    });

    await expect(
      service.handlePaymentWebhook(
        {
          transferType: 'in',
          transferAmount: 150000,
          content: 'PDTKEY ORD-999999',
        },
        { 'x-webhook-secret': 'pdtk_test_secret' },
      ),
    ).rejects.toThrow(BadRequestException);
    expect(txMock.order.update).not.toHaveBeenCalled();
  });
});
