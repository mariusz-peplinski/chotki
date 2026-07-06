import type {Issue, IssueStatus} from './types.js';

export interface Row {
  issue: Issue;
  depth: number;
}

export interface Filter {
  showClosed: boolean;
  status: IssueStatus | null;
  search: string;
}

const STATUS_RANK: Record<IssueStatus, number> = {
  in_progress: 0,
  blocked: 1,
  open: 2,
  deferred: 3,
  closed: 4,
};

export function compareIssues(a: Issue, b: Issue): number {
  const byStatus = (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9);
  if (byStatus !== 0) return byStatus;
  const byPriority = a.priority - b.priority;
  if (byPriority !== 0) return byPriority;
  return b.updated_at.localeCompare(a.updated_at);
}

export function matchesFilter(issue: Issue, filter: Filter): boolean {
  if (!filter.showClosed && issue.status === 'closed') return false;
  if (filter.status && issue.status !== filter.status) return false;
  if (filter.search) {
    const q = filter.search.toLowerCase();
    if (
      !issue.title.toLowerCase().includes(q) &&
      !issue.id.toLowerCase().includes(q)
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Hierarchical rows (epic → children via the `parent` field), sorted by
 * status/priority/recency at each level. A parent that fails the filter is
 * still shown when any descendant matches, so search results keep context.
 */
export function buildTreeRows(issues: Issue[], filter: Filter): Row[] {
  const byId = new Map(issues.map((i) => [i.id, i]));
  const children = new Map<string, Issue[]>();
  const roots: Issue[] = [];
  for (const issue of issues) {
    if (issue.parent && byId.has(issue.parent)) {
      const list = children.get(issue.parent);
      if (list) list.push(issue);
      else children.set(issue.parent, [issue]);
    } else {
      roots.push(issue);
    }
  }

  const include = new Set<string>();
  for (const issue of issues) {
    if (!matchesFilter(issue, filter)) continue;
    include.add(issue.id);
    let parent = issue.parent;
    while (parent && byId.has(parent) && !include.has(parent)) {
      include.add(parent);
      parent = byId.get(parent)?.parent;
    }
  }

  const rows: Row[] = [];
  const visit = (list: Issue[], depth: number) => {
    for (const issue of [...list].sort(compareIssues)) {
      if (!include.has(issue.id)) continue;
      rows.push({issue, depth});
      const kids = children.get(issue.id);
      if (kids) visit(kids, depth + 1);
    }
  };
  visit(roots, 0);
  return rows;
}

/** Flat list for the activity view: everything, most recently updated first. */
export function buildActivityRows(issues: Issue[], search: string): Row[] {
  const filter: Filter = {showClosed: true, status: null, search};
  return issues
    .filter((i) => matchesFilter(i, filter))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map((issue) => ({issue, depth: 0}));
}

/** IDs whose updated_at differs from the previous snapshot (new or edited). */
export function diffChanged(prev: Map<string, string>, issues: Issue[]): string[] {
  return issues
    .filter((i) => prev.get(i.id) !== i.updated_at)
    .map((i) => i.id);
}

export function snapshot(issues: Issue[]): Map<string, string> {
  return new Map(issues.map((i) => [i.id, i.updated_at]));
}

/** Issues that block `issue` (its own `blocks`-type dependencies). */
export function blockedBy(issue: Issue, byId: Map<string, Issue>): Issue[] {
  return (issue.dependencies ?? [])
    .filter((d) => d.type === 'blocks')
    .map((d) => byId.get(d.depends_on_id))
    .filter((i): i is Issue => i !== undefined);
}

/** Issues that `issue` blocks (issues depending on it). */
export function blocks(issue: Issue, issues: Issue[]): Issue[] {
  return issues.filter((other) =>
    (other.dependencies ?? []).some(
      (d) => d.type === 'blocks' && d.depends_on_id === issue.id,
    ),
  );
}
