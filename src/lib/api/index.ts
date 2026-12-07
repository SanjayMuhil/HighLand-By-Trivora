import { IS_DEMO_MODE } from '@/src/config';
import { demoApiAdapter } from './demoAdapter';
import { realApiAdapter } from './realAdapter';
import { subscribeDemoStoreChange } from './storage';
import type { HighlandApiClient } from './types';

export * from './types';
export { subscribeDemoStoreChange };

export const api: HighlandApiClient = IS_DEMO_MODE ? demoApiAdapter : realApiAdapter;
