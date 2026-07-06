import {describe, expect, it} from 'vitest';
import {matchWorktrees, parseWorktrees} from '../src/git/worktrees.js';

const PORCELAIN = `worktree C:/Users/x/code/claudem
HEAD 1111111111111111111111111111111111111111
branch refs/heads/main

worktree C:/Users/x/code/wt/claudem-mfe.2-fix-ux
HEAD 2222222222222222222222222222222222222222
branch refs/heads/claudem-mfe.2-fix-ux

worktree C:/Users/x/code/wt/detached-one
HEAD 3333333333333333333333333333333333333333
detached
`;

describe('parseWorktrees', () => {
  it('parses paths, heads and branch names', () => {
    const wts = parseWorktrees(PORCELAIN);
    expect(wts).toHaveLength(3);
    expect(wts[0]!.branch).toBe('main');
    expect(wts[1]!.path).toBe('C:/Users/x/code/wt/claudem-mfe.2-fix-ux');
    expect(wts[1]!.branch).toBe('claudem-mfe.2-fix-ux');
    expect(wts[2]!.branch).toBeUndefined();
  });
});

describe('matchWorktrees', () => {
  const wts = parseWorktrees(PORCELAIN);

  it('matches by branch containing the bead id', () => {
    const map = matchWorktrees(wts, ['claudem-mfe.2', 'claudem-abc']);
    expect(map.get('claudem-mfe.2')?.branch).toBe('claudem-mfe.2-fix-ux');
    expect(map.has('claudem-abc')).toBe(false);
  });

  it('prefers the longest matching id (child beats epic)', () => {
    const map = matchWorktrees(wts, ['claudem-mfe', 'claudem-mfe.2']);
    expect(map.has('claudem-mfe.2')).toBe(true);
    expect(map.has('claudem-mfe')).toBe(false);
  });

  it('requires word boundaries so p-1 does not match p-11', () => {
    const [wt] = parseWorktrees('worktree /x/wt-p-11\nbranch refs/heads/p-11-thing\n');
    const map = matchWorktrees([wt!], ['p-1', 'p-11']);
    expect(map.has('p-1')).toBe(false);
    expect(map.get('p-11')).toBeDefined();
  });

  it('matches by directory basename when detached', () => {
    const map = matchWorktrees(
      parseWorktrees('worktree /x/wt/claudem-9zz\nHEAD abc\ndetached\n'),
      ['claudem-9zz'],
    );
    expect(map.get('claudem-9zz')?.path).toBe('/x/wt/claudem-9zz');
  });
});
