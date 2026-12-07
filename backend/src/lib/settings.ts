import { Prisma } from '@prisma/client';
import { DEFAULT_PROPERTY_SETTINGS, PropertySettingsPayload } from '../config/siteConfig';
import { prisma } from './prisma';

const SETTINGS_KEY = 'high_guesthouse_settings';

export async function getPropertySettings(): Promise<PropertySettingsPayload> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: SETTINGS_KEY } });
    if (!row || typeof row.valueJson !== 'object' || row.valueJson === null) {
      return DEFAULT_PROPERTY_SETTINGS;
    }
    return {
      ...DEFAULT_PROPERTY_SETTINGS,
      ...(row.valueJson as Partial<PropertySettingsPayload>),
    };
  } catch {
    return DEFAULT_PROPERTY_SETTINGS;
  }
}

export async function updatePropertySettings(
  patch: Partial<PropertySettingsPayload>
): Promise<PropertySettingsPayload> {
  const current = await getPropertySettings();
  const next: PropertySettingsPayload = {
    ...current,
    ...patch,
  };
  await prisma.siteSetting.upsert({
    where: { key: SETTINGS_KEY },
    update: { valueJson: next as unknown as Prisma.InputJsonValue },
    create: { key: SETTINGS_KEY, valueJson: next as unknown as Prisma.InputJsonValue },
  });
  return next;
}
