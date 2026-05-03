// Backfill CLI: node receiver/src/backfill/cli.js [--source=chatwoot|ghost|all]
//
// Usage:
//   node receiver/src/backfill/cli.js --source=all
//   node receiver/src/backfill/cli.js --source=chatwoot
//   node receiver/src/backfill/cli.js --source=ghost

import { runChatwootBackfill } from './chatwoot-backfill.js';
import { runGhostBackfill } from './ghost-backfill.js';

type Source = 'chatwoot' | 'ghost' | 'all';

function parseArgs(): { source: Source } {
  const args = process.argv.slice(2);
  let source: Source = 'all';

  for (const arg of args) {
    if (arg.startsWith('--source=')) {
      const val = arg.split('=')[1] as string;
      if (val === 'chatwoot' || val === 'ghost' || val === 'all') {
        source = val;
      } else {
        console.error(`Unknown source: ${val}. Must be chatwoot, ghost, or all.`);
        process.exit(1);
      }
    }
  }

  return { source };
}

type BackfillSummary = {
  source: string;
  processed: number;
  skipped: number;
  errors: number;
  durationMs: number;
};

async function main(): Promise<void> {
  const { source } = parseArgs();
  const summaries: BackfillSummary[] = [];

  if (source === 'chatwoot' || source === 'all') {
    console.log('[backfill] Starting Chatwoot backfill...');
    const start = Date.now();
    const result = await runChatwootBackfill();
    summaries.push({ source: 'chatwoot', ...result, durationMs: Date.now() - start });
    console.log('[backfill] Chatwoot done:', summaries[summaries.length - 1]);
  }

  if (source === 'ghost' || source === 'all') {
    console.log('[backfill] Starting Ghost backfill...');
    const start = Date.now();
    const result = await runGhostBackfill();
    summaries.push({ source: 'ghost', ...result, durationMs: Date.now() - start });
    console.log('[backfill] Ghost done:', summaries[summaries.length - 1]);
  }

  console.log('\n=== Backfill Summary ===');
  for (const s of summaries) {
    console.log(
      `${s.source}: processed=${s.processed} skipped=${s.skipped} errors=${s.errors} duration=${s.durationMs}ms`,
    );
  }

  const totalErrors = summaries.reduce((acc, s) => acc + s.errors, 0);
  process.exit(totalErrors > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('[backfill] Fatal error:', err);
  process.exit(1);
});
