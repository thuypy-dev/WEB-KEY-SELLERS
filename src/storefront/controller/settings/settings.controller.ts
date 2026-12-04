import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { parseExtendedSettings } from '../../../common/config/system-settings.util';

@Controller('settings')
export class SettingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('public')
  async getPublicSettings() {
    const config = await this.prisma.systemConfig.findUnique({
      where: { id: 1 },
    });

    const extended = parseExtendedSettings(config?.settingsJson);
    const {
      adminNotifyEmail: _hiddenEmail,
      webhookSecret: _hiddenSecret,
      ...publicFields
    } = extended;

    return {
      maintenanceMode: config?.maintenanceMode ?? false,
      bankInfo: config?.bankInfo ?? '',
      ...publicFields,
    };
  }
}
