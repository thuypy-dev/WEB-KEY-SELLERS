import { BadRequestException } from '@nestjs/common';
import { StockStatus } from '@prisma/client';
import { OrdersService } from './orders.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { EncryptionService } from '../../../admin/utils/encryption/encryption.service';
import { InteractionsService } from '../interactions/interactions.service';
import { MailService } from '../../../mail/mail.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: {
    $transaction: jest.Mock;
    productVariant: { findUnique: jest.Mock };
    systemConfig: { findUnique: jest.Mock };
  };
  let txMock: {
    productVariant: { findUnique: jest.Mock };
    stockItem: { findMany: jest.Mock; updateMany: jest.Mock };
    order: { create: jest.Mock };
  };
  let encryptionService: { decrypt: jest.Mock };
  let interactionsService: { logInteraction: jest.Mock };
  let mailService: { sendNewOrderNotification: jest.Mock };

  beforeEach(() => {
    txMock = {
      productVariant: { findUnique: jest.fn() },
      stockItem: { findMany: jest.fn(), updateMany: jest.fn() },
      order: { create: jest.fn() },
    };
    prisma = {
      $transaction: jest.fn(
        async (cb: (tx: typeof txMock) => Promise<unknown>) => cb(txMock),
      ),
      productVariant: {
        findUnique: jest.fn().mockResolvedValue({ productId: 10 }),
      },
      systemConfig: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          emailNotification: true,
          settingsJson: JSON.stringify({
            storeName: 'PDTKey',
            adminNotifyEmail: 'admin@pdtkey.com',
          }),
        }),
      },
    };
    encryptionService = { decrypt: jest.fn((v: string) => v) };
    interactionsService = {
      logInteraction: jest.fn().mockResolvedValue(undefined),
    };
    mailService = {
      sendNewOrderNotification: jest.fn().mockResolvedValue(true),
    };

    service = new OrdersService(
      prisma as unknown as PrismaService,
      encryptionService as unknown as EncryptionService,
      interactionsService as unknown as InteractionsService,
      mailService as unknown as MailService,
    );
  });

  it('creates order and locks available stock items', async () => {
    txMock.productVariant.findUnique.mockResolvedValue({
      id: 5,
      name: '1 Tháng',
      price: 50000,
    });
    txMock.stockItem.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    txMock.stockItem.updateMany.mockResolvedValue({ count: 2 });
    txMock.order.create.mockResolvedValue({ id: 99, code: '#ORD-123456' });

    const res = await service.create({
      userId: 'user-1',
      totalAmount: 100000,
      items: [{ variantId: 5, quantity: 2 }],
    });

    expect(txMock.stockItem.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [1, 2] } },
      data: { status: StockStatus.LOCKED },
    });
    expect(res.orderId).toBe(99);
    expect(res.code).toMatch(/^#ORD-\d{6}$/);
  });

  it('throws BadRequestException when stock is insufficient', async () => {
    txMock.productVariant.findUnique.mockResolvedValue({
      id: 5,
      name: '1 Tháng',
      price: 50000,
    });
    txMock.stockItem.findMany.mockResolvedValue([{ id: 1 }]);

    await expect(
      service.create({
        userId: 'user-1',
        totalAmount: 100000,
        items: [{ variantId: 5, quantity: 2 }],
      }),
    ).rejects.toThrow(BadRequestException);
    expect(txMock.order.create).not.toHaveBeenCalled();
  });
});
