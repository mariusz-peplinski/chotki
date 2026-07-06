import {describe, expect, it} from 'vitest';
import {
  buildActivityRows,
  buildTreeRows,
  compareIssues,
  diffChanged,
  snapshot,
  blockedBy,
  blocks,
} from '../src/beads/tree.js';
import type {Issue} from '../src/beads/types.js';

function issue(partial: Partial<Issue> & {id: string}): Issue {
  return {
    title: partial.id,
    status: 'open',
    priority: 2,
    issue_type: 'task',
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
    ...partial,
  } as Issue;
}

const epic = issue({id: 'p-1', title: 'Epic', issue_type: 'epic', priority: 1});
const childInProgress = issue({
  id: 'p-1.2',
  title: 'Child B',
  parent: 'p-1',
  status: 'in_progress',
  updated_at: '2026-07-02T00:00:00Z',
});
const childOpen = issue({id: 'p-1.1', title: 'Child A', parent: 'p-1'});
const closed = issue({id: 'p-2', title: 'Done', status: 'closed'});
const lone = issue({id: 'p-3', title: 'Standalone bugfix', priority: 0});

const all = [epic, childInProgress, childOpen, closed, lone];

describe('buildTreeRows', () => {
  it('nests children under parents with depth', () => {
    const rows = buildTreeRows(all, {showClosed: false, status: null, search: ''});
    const ids = rows.map((r) => r.issue.id);
    expect(ids).toEqual(['p-3', 'p-1', 'p-1.2', 'p-1.1']);
    expect(rows[1]!.depth).toBe(0);
    expect(rows[2]!.depth).toBe(1);
  });

  it('hides closed unless showClosed', () => {
    const rows = buildTreeRows(all, {showClosed: true, status: null, search: ''});
    expect(rows.map((r) => r.issue.id)).toContain('p-2');
  });

  it('keeps ancestors of search matches', () => {
    const rows = buildTreeRows(all, {showClosed: false, status: null, search: 'child b'});
    expect(rows.map((r) => r.issue.id)).toEqual(['p-1', 'p-1.2']);
  });

  it('status filter narrows to matching issues (plus ancestors)', () => {
    const rows = buildTreeRows(all, {showClosed: false, status: 'in_progress', search: ''});
    expect(rows.map((r) => r.issue.id)).toEqual(['p-1', 'p-1.2']);
  });
});

describe('compareIssues', () => {
  it('ranks in_progress before open, then priority', () => {
    expect(compareIssues(childInProgress, childOpen)).toBeLessThan(0);
    expect(compareIssues(lone, epic)).toBeLessThan(0); // both open, P0 < P1
  });
});

describe('buildActivityRows', () => {
  it('sorts by updated_at desc and includes closed', () => {
    const rows = buildActivityRows(all, '');
    expect(rows[0]!.issue.id).toBe('p-1.2');
    expect(rows.map((r) => r.issue.id)).toContain('p-2');
  });
});

describe('diffChanged', () => {
  it('reports new and edited issues only', () => {
    const prev = snapshot(all);
    const edited = {...childOpen, updated_at: '2026-07-03T00:00:00Z'};
    const added = issue({id: 'p-9'});
    const changed = diffChanged(prev, [epic, edited, added]);
    expect(changed.sort()).toEqual(['p-1.1', 'p-9']);
  });
});

describe('dependency helpers', () => {
  const a = issue({
    id: 'd-1',
    dependencies: [
      {issue_id: 'd-1', depends_on_id: 'd-2', type: 'blocks'},
      {issue_id: 'd-1', depends_on_id: 'd-3', type: 'parent-child'},
    ],
  });
  const b = issue({id: 'd-2'});
  const c = issue({id: 'd-3'});
  const byId = new Map([a, b, c].map((i) => [i.id, i]));

  it('blockedBy returns only blocks-type dependencies', () => {
    expect(blockedBy(a, byId).map((i) => i.id)).toEqual(['d-2']);
  });

  it('blocks finds reverse dependencies', () => {
    expect(blocks(b, [a, b, c]).map((i) => i.id)).toEqual(['d-1']);
  });
});
