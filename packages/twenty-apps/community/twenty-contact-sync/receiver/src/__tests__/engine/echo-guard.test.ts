import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerOutboundWrite,
  isEcho,
  clearEchoMarker,
} from '../../../../shared/engine/echo-guard.js';

const RedisMock = (await import('ioredis-mock')).default;

describe('echo-guard', () => {
  let redis: InstanceType<typeof RedisMock>;

  beforeEach(() => {
    redis = new RedisMock();
  });

  it('detects an echo when syncedAt matches the registered outbound write', async () => {
    const fp = {
      source: 'chatwoot' as const,
      externalId: '42',
      syncedAt: '2024-01-01T00:00:00.000Z',
    };
    await registerOutboundWrite(redis as never, fp);
    const echo = await isEcho(redis as never, fp);
    expect(echo).toBe(true);
  });

  it('returns false when no outbound write was registered', async () => {
    const echo = await isEcho(redis as never, {
      source: 'chatwoot',
      externalId: '999',
      syncedAt: '2024-01-01T00:00:00.000Z',
    });
    expect(echo).toBe(false);
  });

  it('returns false when syncedAt differs from registered value', async () => {
    await registerOutboundWrite(redis as never, {
      source: 'ghost',
      externalId: 'g1',
      syncedAt: '2024-01-01T00:00:00.000Z',
    });
    const echo = await isEcho(redis as never, {
      source: 'ghost',
      externalId: 'g1',
      syncedAt: '2024-06-01T00:00:00.000Z', // different timestamp
    });
    expect(echo).toBe(false);
  });

  it('clearEchoMarker removes the echo entry', async () => {
    const fp = {
      source: 'chatwoot' as const,
      externalId: '55',
      syncedAt: '2024-01-01T00:00:00.000Z',
    };
    await registerOutboundWrite(redis as never, fp);
    await clearEchoMarker(redis as never, fp);
    const echo = await isEcho(redis as never, fp);
    expect(echo).toBe(false);
  });
});
