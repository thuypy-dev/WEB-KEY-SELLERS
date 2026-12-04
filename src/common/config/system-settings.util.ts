export interface ExtendedSystemSettings {
  storeName: string;
  hotline: string;
  supportEmail: string;
  address: string;
  facebookUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  bankId: string;
  bankName: string;
  bankAccountNo: string;
  bankAccountName: string;
  adminNotifyEmail: string;
  autoPaymentEnabled: boolean;
  webhookProvider: string;
  webhookSecret: string;
}

export const DEFAULT_EXTENDED_SETTINGS: ExtendedSystemSettings = {
  storeName: 'PDTKey',
  hotline: '0788829507',
  supportEmail: 'support@pdtkey.com',
  address: 'Tòa nhà PDT, TP. Hồ Chí Minh, Việt Nam',
  facebookUrl: '',
  youtubeUrl: '',
  instagramUrl: '',
  bankId: 'MB',
  bankName: 'MB Bank (Ngân hàng Quân Đội)',
  bankAccountNo: '0788829507',
  bankAccountName: 'PHAN DUC THUY',
  adminNotifyEmail: 'support@pdtkey.com',
  autoPaymentEnabled: false,
  webhookProvider: 'sepay',
  webhookSecret: '',
};

export function parseExtendedSettings(
  settingsJson?: string | null,
): ExtendedSystemSettings {
  if (!settingsJson) {
    return { ...DEFAULT_EXTENDED_SETTINGS };
  }
  try {
    const parsed = JSON.parse(settingsJson);
    return {
      ...DEFAULT_EXTENDED_SETTINGS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return { ...DEFAULT_EXTENDED_SETTINGS };
  }
}

export function extractExtendedPayload(
  data: Record<string, any>,
): ExtendedSystemSettings {
  const result: ExtendedSystemSettings = { ...DEFAULT_EXTENDED_SETTINGS };
  (
    Object.keys(DEFAULT_EXTENDED_SETTINGS) as Array<
      keyof ExtendedSystemSettings
    >
  ).forEach((key) => {
    const defaultVal = DEFAULT_EXTENDED_SETTINGS[key];
    if (typeof defaultVal === 'boolean' && typeof data?.[key] === 'boolean') {
      (result[key] as boolean) = data[key];
    } else if (
      typeof defaultVal === 'string' &&
      typeof data?.[key] === 'string'
    ) {
      (result[key] as string) = data[key].trim();
    }
  });
  return result;
}
