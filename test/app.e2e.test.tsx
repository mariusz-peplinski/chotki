import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {render} from 'ink-testing-library';
import {describe, expect, it} from 'vitest';
import {runBd} from '../src/beads/bd.js';
import {discoverProject} from '../src/beads/discover.js';
import {App} from '../src/ui/App.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const project = discoverProject(repoRoot);
const hasDb = project?.projectDir === repoRoot;
const beadsDir = project?.beadsDir ?? '';

async function waitFor(check: () => boolean, timeoutMs = 8000): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('waitFor timed out');
    }
    await new Promise((r) => setTimeout(r, 100));
  }
}

// Uses the repo's own dev .beads database and the real bd binary; skipped
// when either is missing so the pure-logic tests stay green anywhere.
describe.skipIf(!hasDb)('App e2e (real bd)', () => {
  it('renders issues, switches views, and picks up live bd changes', async () => {
    const {lastFrame, stdin, unmount} = render(
      <App projectDir={repoRoot} beadsDir={beadsDir} projectName="chotki" />,
    );
    try {
      await waitFor(() => lastFrame()!.includes('Test task for schema discovery'));
      expect(lastFrame()).toContain('chotki');

      stdin.write('2'); // epics view — dev db has none
      await waitFor(() => lastFrame()!.includes('no tasks match'));

      stdin.write('1');
      await waitFor(() => lastFrame()!.includes('Test task for schema discovery'));

      // live update: flip status via bd, the watcher should refresh the UI
      await runBd(['update', 'chotki-8eb', '--status', 'blocked'], repoRoot);
      try {
        await waitFor(() => lastFrame()!.includes('⊘'), 12_000);
      } finally {
        await runBd(['update', 'chotki-8eb', '--status', 'in_progress'], repoRoot);
      }
    } finally {
      unmount();
    }
  }, 40_000);
});
