import {Box, Text} from 'ink';
import type {Issue} from '../beads/types.js';

export interface HeaderProps {
  projectName: string;
  issues: Issue[];
  lastRefresh: number | null;
  error: string | null;
}

export function Header({projectName, issues, lastRefresh, error}: HeaderProps) {
  const count = (status: string) => issues.filter((i) => i.status === status).length;
  const time = lastRefresh
    ? new Date(lastRefresh).toLocaleTimeString('en-GB', {hour12: false})
    : '…';

  return (
    <Box justifyContent="space-between" paddingX={1}>
      <Text>
        <Text bold color="cyan">chotki</Text>
        <Text dimColor> · </Text>
        <Text bold>{projectName}</Text>
        <Text dimColor> · ⟳ {time}</Text>
        {error ? <Text color="red">  ⚠ {error}</Text> : null}
      </Text>
      <Text>
        <Text color="green">○ {count('open')}</Text>
        <Text dimColor> · </Text>
        <Text color="yellow">▶ {count('in_progress')}</Text>
        <Text dimColor> · </Text>
        <Text color="red">⊘ {count('blocked')}</Text>
        <Text dimColor> · </Text>
        <Text color="blue">⋯ {count('deferred')}</Text>
        <Text dimColor> · </Text>
        <Text color="gray">✓ {count('closed')}</Text>
      </Text>
    </Box>
  );
}
