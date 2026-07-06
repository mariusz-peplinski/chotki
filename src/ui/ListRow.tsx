import {Text} from 'ink';
import type {Issue} from '../beads/types.js';
import {priorityColor, statusColor, statusSymbol, WORKTREE_MARK} from './theme.js';

export interface ListRowProps {
  issue: Issue;
  depth?: number;
  selected: boolean;
  changed: boolean;
  hasWorktree: boolean;
  prefix?: string;
  suffix?: string;
}

/**
 * One issue line. The selected row drops per-segment colors for a single
 * inverse style — mixing nested colors with a background reads badly.
 */
export function ListRow({issue, depth = 0, selected, changed, hasWorktree, prefix, suffix}: ListRowProps) {
  const indent = '  '.repeat(depth);
  const mark = changed ? '●' : ' ';
  const symbol = statusSymbol(issue.status);
  const type = issue.issue_type !== 'task' ? ` [${issue.issue_type}]` : '';
  const wt = hasWorktree ? ` ${WORKTREE_MARK}` : '';
  const tail = suffix ? ` ${suffix}` : '';
  const head = prefix ?? '';

  if (selected) {
    return (
      <Text wrap="truncate-end" color="black" backgroundColor="cyan">
        {mark}{head}{indent} {symbol} P{issue.priority} {issue.id} {issue.title}{type}{wt}{tail}
      </Text>
    );
  }
  return (
    <Text wrap="truncate-end">
      <Text color="yellowBright">{mark}</Text>
      {head ? <Text dimColor>{head}</Text> : null}
      {indent}{' '}
      <Text color={statusColor(issue.status)}>{symbol}</Text>{' '}
      <Text color={priorityColor(issue.priority)}>P{issue.priority}</Text>{' '}
      <Text dimColor>{issue.id}</Text>{' '}
      <Text color={issue.status === 'closed' ? 'gray' : undefined}>{issue.title}</Text>
      {type ? <Text color="magenta">{type}</Text> : null}
      {wt}
      {tail ? <Text dimColor>{tail}</Text> : null}
    </Text>
  );
}
