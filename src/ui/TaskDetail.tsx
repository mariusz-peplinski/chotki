import {Box, Text} from 'ink';
import type {DetailLine} from './detail.js';

export interface TaskDetailProps {
  lines: DetailLine[];
  scroll: number;
  height: number;
}

export function TaskDetail({lines, scroll, height}: TaskDetailProps) {
  if (lines.length === 0) {
    return (
      <Box height={height} alignItems="center" justifyContent="center">
        <Text dimColor>wybierz zadanie</Text>
      </Box>
    );
  }
  const hasMoreBelow = scroll + height < lines.length;
  const bodyHeight = hasMoreBelow ? height - 1 : height;
  const visible = lines.slice(scroll, scroll + bodyHeight);

  return (
    <Box flexDirection="column" height={height}>
      {visible.map((line, i) => (
        <Text
          key={scroll + i}
          wrap="truncate-end"
          bold={line.bold}
          dimColor={line.dim}
          color={line.color}
        >
          {line.text || ' '}
        </Text>
      ))}
      {hasMoreBelow ? (
        <Text dimColor>↓ {lines.length - scroll - bodyHeight} więcej (^d)</Text>
      ) : null}
    </Box>
  );
}
