import {execFile} from 'node:child_process';
import path from 'node:path';

export interface Worktree {
  path: string;
  head?: string;
  branch?: string;
}

export function parseWorktrees(porcelain: string): Worktree[] {
  const result: Worktree[] = [];
  let current: Worktree | null = null;
  for (const line of porcelain.split(/\r?\n/)) {
    if (line.startsWith('worktree ')) {
      current = {path: line.slice('worktree '.length)};
      result.push(current);
    } else if (line.startsWith('HEAD ') && current) {
      current.head = line.slice('HEAD '.length);
    } else if (line.startsWith('branch ') && current) {
      current.branch = line.slice('branch '.length).replace(/^refs\/heads\//, '');
    } else if (line === '') {
      current = null;
    }
  }
  return result;
}

function containsId(haystack: string, id: string): boolean {
  const lower = haystack.toLowerCase();
  const needle = id.toLowerCase();
  const isWordChar = (ch: string | undefined) => ch !== undefined && /[a-z0-9]/.test(ch);
  let from = 0;
  for (;;) {
    const i = lower.indexOf(needle, from);
    if (i === -1) return false;
    if (!isWordChar(lower[i - 1]) && !isWordChar(lower[i + needle.length])) {
      return true;
    }
    from = i + 1;
  }
}

/**
 * Match worktrees to bead IDs by branch name or directory basename
 * (e.g. branch `claudem-mfe.2-fix-ux` → bead `claudem-mfe.2`). When several
 * IDs match one worktree the longest wins, so a child bead beats its epic.
 */
export function matchWorktrees(
  worktrees: Worktree[],
  ids: string[],
): Map<string, Worktree> {
  const map = new Map<string, Worktree>();
  const longestFirst = [...ids].sort((a, b) => b.length - a.length);
  for (const wt of worktrees) {
    const haystacks = [wt.branch ?? '', path.basename(wt.path)];
    const best = longestFirst.find((id) => haystacks.some((h) => containsId(h, id)));
    if (best && !map.has(best)) map.set(best, wt);
  }
  return map;
}

export function fetchWorktrees(projectDir: string): Promise<Worktree[]> {
  return new Promise((resolve) => {
    execFile(
      'git',
      ['worktree', 'list', '--porcelain'],
      {cwd: projectDir, windowsHide: true, maxBuffer: 16 * 1024 * 1024},
      (error, stdout) => {
        resolve(error ? [] : parseWorktrees(stdout));
      },
    );
  });
}
