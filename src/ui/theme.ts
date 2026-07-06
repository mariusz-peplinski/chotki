import type {IssueStatus} from '../beads/types.js';

export function statusSymbol(status: IssueStatus): string {
  switch (status) {
    case 'open':
      return '○';
    case 'in_progress':
      return '▶';
    case 'blocked':
      return '⊘';
    case 'deferred':
      return '⋯';
    case 'closed':
      return '✓';
    default:
      return '?';
  }
}

export function statusColor(status: IssueStatus): string {
  switch (status) {
    case 'open':
      return 'green';
    case 'in_progress':
      return 'yellow';
    case 'blocked':
      return 'red';
    case 'deferred':
      return 'blue';
    case 'closed':
      return 'gray';
    default:
      return 'white';
  }
}

export function priorityColor(priority: number): string {
  if (priority <= 0) return 'redBright';
  if (priority === 1) return 'magenta';
  if (priority === 2) return 'white';
  return 'gray';
}

export const WORKTREE_MARK = '🌲';
