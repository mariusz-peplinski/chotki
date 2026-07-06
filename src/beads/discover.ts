import {existsSync, statSync} from 'node:fs';
import path from 'node:path';

export interface Project {
  projectDir: string;
  beadsDir: string;
}

/**
 * Files that mark a .beads directory as a real project database.
 * ~/.beads exists too (bd's global state, e.g. eventsData) and must not match.
 */
const PROJECT_MARKERS = ['issues.jsonl', 'config.yaml', 'metadata.json'];

function isProjectBeadsDir(candidate: string): boolean {
  try {
    if (!existsSync(candidate) || !statSync(candidate).isDirectory()) return false;
    return PROJECT_MARKERS.some((marker) => existsSync(path.join(candidate, marker)));
  } catch {
    return false;
  }
}

/** Walk up from startDir looking for a project .beads directory, like bd does. */
export function discoverProject(startDir: string): Project | null {
  let dir = path.resolve(startDir);
  for (;;) {
    const candidate = path.join(dir, '.beads');
    if (isProjectBeadsDir(candidate)) {
      return {projectDir: dir, beadsDir: candidate};
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
