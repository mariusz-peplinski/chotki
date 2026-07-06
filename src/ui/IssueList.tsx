import {Box, Text} from 'ink';
import type {EpicStatus} from '../beads/types.js';
import type {Row} from '../beads/tree.js';
import type {Worktree} from '../git/worktrees.js';
import {timeAgo} from '../util/text.js';
import {ListRow} from './ListRow.js';
import {windowSlice} from './window.js';

export interface IssueListProps {
  rows: Row[];
  selectedId: string | null;
  changedIds: Set<string>;
  worktreeByIssue: Map<string, Worktree>;
  height: number;
  /** epics view: progress suffix per epic id */
  epicById?: Map<string, EpicStatus>;
  /** activity view: show "N ago" suffix */
  showAge?: boolean;
}

export function IssueList({
  rows,
  selectedId,
  changedIds,
  worktreeByIssue,
  height,
  epicById,
  showAge,
}: IssueListProps) {
  if (rows.length === 0) {
    return (
      <Box height={height} alignItems="center" justifyContent="center">
        <Text dimColor>brak zadań pasujących do filtrów</Text>
      </Box>
    );
  }
  const selectedIndex = rows.findIndex((r) => r.issue.id === selectedId);
  const {start, visible} = windowSlice(rows, selectedIndex, height);
  const effectiveIndex = selectedIndex === -1 ? 0 : selectedIndex;

  return (
    <Box flexDirection="column" height={height}>
      {visible.map((row, i) => {
        const suffixParts: string[] = [];
        const epic = epicById?.get(row.issue.id);
        if (epic) {
          const bar = 10;
          const filled =
            epic.total_children > 0
              ? Math.round((epic.closed_children / epic.total_children) * bar)
              : 0;
          suffixParts.push(
            `[${'█'.repeat(filled)}${'░'.repeat(bar - filled)}] ${epic.closed_children}/${epic.total_children}`,
          );
        }
        return (
          <ListRow
            key={row.issue.id}
            issue={row.issue}
            depth={row.depth}
            selected={start + i === effectiveIndex}
            changed={changedIds.has(row.issue.id)}
            hasWorktree={worktreeByIssue.has(row.issue.id)}
            prefix={showAge ? timeAgo(row.issue.updated_at).padStart(4) : undefined}
            suffix={suffixParts.join(' ') || undefined}
          />
        );
      })}
    </Box>
  );
}
