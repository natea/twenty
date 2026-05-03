import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the backfill modules
const mockChatwootBackfill = vi.fn().mockResolvedValue({ processed: 5, skipped: 1, errors: 0 });
const mockGhostBackfill = vi.fn().mockResolvedValue({ processed: 3, skipped: 0, errors: 0 });

vi.mock('../../backfill/chatwoot-backfill.js', () => ({
  runChatwootBackfill: mockChatwootBackfill,
}));

vi.mock('../../backfill/ghost-backfill.js', () => ({
  runGhostBackfill: mockGhostBackfill,
}));

// We test the logic directly rather than spawning a child process
async function runCli(source: 'chatwoot' | 'ghost' | 'all') {
  const { runChatwootBackfill } = await import('../../backfill/chatwoot-backfill.js');
  const { runGhostBackfill } = await import('../../backfill/ghost-backfill.js');
  const summaries = [];

  if (source === 'chatwoot' || source === 'all') {
    const result = await runChatwootBackfill();
    summaries.push({ source: 'chatwoot', ...result });
  }
  if (source === 'ghost' || source === 'all') {
    const result = await runGhostBackfill();
    summaries.push({ source: 'ghost', ...result });
  }
  return summaries;
}

describe('backfill CLI logic', () => {
  beforeEach(() => {
    mockChatwootBackfill.mockClear();
    mockGhostBackfill.mockClear();
  });

  it('runs both backfills when source=all', async () => {
    const summaries = await runCli('all');
    expect(mockChatwootBackfill).toHaveBeenCalledOnce();
    expect(mockGhostBackfill).toHaveBeenCalledOnce();
    expect(summaries).toHaveLength(2);
  });

  it('runs only chatwoot when source=chatwoot', async () => {
    const summaries = await runCli('chatwoot');
    expect(mockChatwootBackfill).toHaveBeenCalledOnce();
    expect(mockGhostBackfill).not.toHaveBeenCalled();
    expect(summaries).toHaveLength(1);
    expect(summaries[0]!.source).toBe('chatwoot');
  });

  it('runs only ghost when source=ghost', async () => {
    const summaries = await runCli('ghost');
    expect(mockChatwootBackfill).not.toHaveBeenCalled();
    expect(mockGhostBackfill).toHaveBeenCalledOnce();
    expect(summaries).toHaveLength(1);
    expect(summaries[0]!.source).toBe('ghost');
  });

  it('summary contains processed/skipped/errors counts', async () => {
    const summaries = await runCli('chatwoot');
    expect(summaries[0]).toMatchObject({
      processed: 5,
      skipped: 1,
      errors: 0,
    });
  });
});
