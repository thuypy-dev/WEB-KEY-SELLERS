import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  extractExtendedPayload,
  parseExtendedSettings,
} from '../../../common/config/system-settings.util';

@Injectable()
export class AdminSettingsService {
  constructor(private prisma: PrismaService) {}

  private getSystemStatus() {
    return {
      smtpConfigured: Boolean(
        process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS,
      ),
      googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID),
      aiServiceConfigured: Boolean(
        process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000',
      ),
    };
  }

  // Lấy cấu hình (Luôn lấy ID = 1)
  async getConfig() {
    let config = await this.prisma.systemConfig.findUnique({
      where: { id: 1 },
    });
    if (!config) {
      config = await this.prisma.systemConfig.create({
        data: {
          maintenanceMode: false,
          emailNotification: true,
          bankInfo: '',
        },
      });
    }

    const extended = parseExtendedSettings(config.settingsJson);
    return {
      id: config.id,
      maintenanceMode: config.maintenanceMode,
      emailNotification: config.emailNotification,
      bankInfo: config.bankInfo || '',
      ...extended,
      systemStatus: this.getSystemStatus(),
      updatedAt: config.updatedAt,
    };
  }

  // Cập nhật cấu hình
  async updateConfig(data: any) {
    const existing = await this.prisma.systemConfig.findUnique({
      where: { id: 1 },
    });
    const currentExtended = parseExtendedSettings(existing?.settingsJson);
    const mergedExtended = extractExtendedPayload({
      ...currentExtended,
      ...data,
    });

    const updated = await this.prisma.systemConfig.upsert({
      where: { id: 1 },
      update: {
        maintenanceMode:
          typeof data.maintenanceMode === 'boolean'
            ? data.maintenanceMode
            : (existing?.maintenanceMode ?? false),
        emailNotification:
          typeof data.emailNotification === 'boolean'
            ? data.emailNotification
            : (existing?.emailNotification ?? true),
        bankInfo:
          typeof data.bankInfo === 'string'
            ? data.bankInfo
            : (existing?.bankInfo ?? ''),
        settingsJson: JSON.stringify(mergedExtended),
      },
      create: {
        maintenanceMode: Boolean(data.maintenanceMode),
        emailNotification: data.emailNotification ?? true,
        bankInfo: typeof data.bankInfo === 'string' ? data.bankInfo : '',
        settingsJson: JSON.stringify(mergedExtended),
      },
    });

    return {
      id: updated.id,
      maintenanceMode: updated.maintenanceMode,
      emailNotification: updated.emailNotification,
      bankInfo: updated.bankInfo || '',
      ...mergedExtended,
      systemStatus: this.getSystemStatus(),
      updatedAt: updated.updatedAt,
    };
  }
}
