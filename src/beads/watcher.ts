import {watch, type FSWatcher} from 'node:fs';

const DEBOUNCE_MS = 300;
const FALLBACK_INTERVAL_MS = 10_000;

/**
 * Signal-based refresh: bd rewrites .beads/issues.jsonl and last-touched on
 * every mutation, so watching the .beads directory catches all writes fast.
 * A slow interval covers filesystems where fs.watch is unreliable.
 * Returns a dispose function.
 */
export function watchBeads(beadsDir: string, onChange: () => void): () => void {
  let debounce: NodeJS.Timeout | undefined;
  const fire = () => {
    clearTimeout(debounce);
    debounce = setTimeout(onChange, DEBOUNCE_MS);
  };

  let watcher: FSWatcher | undefined;
  try {
    watcher = watch(beadsDir, {persistent: false}, fire);
    watcher.on('error', () => watcher?.close());
  } catch {
    // fall through to interval-only refresh
  }
  const interval = setInterval(onChange, FALLBACK_INTERVAL_MS);

  return () => {
    watcher?.close();
    clearInterval(interval);
    clearTimeout(debounce);
  };
}
