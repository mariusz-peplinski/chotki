import {useCallback, useEffect, useMemo, useReducer, useRef, useState} from 'react';
import {Box, Text, useApp, useInput} from 'ink';
import {fetchEpicStatuses, fetchIssues} from '../beads/bd.js';
import {
  buildActivityRows,
  buildTreeRows,
  compareIssues,
  matchesFilter,
  type Row,
} from '../beads/tree.js';
import {watchBeads} from '../beads/watcher.js';
import {fetchWorktrees, matchWorktrees} from '../git/worktrees.js';
import {
  CHANGED_MARK_MS,
  initialState,
  nextView,
  reducer,
  type View,
} from '../state/store.js';
import {buildDetailLines} from './detail.js';
import {Header} from './Header.js';
import {useComments, useTermSize} from './hooks.js';
import {IssueList} from './IssueList.js';
import {TaskDetail} from './TaskDetail.js';

export interface AppProps {
  projectDir: string;
  beadsDir: string;
  projectName: string;
}

const VIEW_LABELS: Array<{view: View; label: string}> = [
  {view: 'tasks', label: '1 Zadania'},
  {view: 'epics', label: '2 Epiki'},
  {view: 'activity', label: '3 Aktywność'},
];

export function App({projectDir, beadsDir, projectName}: AppProps) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const {exit} = useApp();
  const {columns, rows: termRows} = useTermSize();
  const [, setTick] = useState(0);

  const inFlight = useRef(false);
  const pending = useRef(false);
  const refreshRef = useRef<() => void>(() => {});
  const refresh = useCallback(async () => {
    if (inFlight.current) {
      pending.current = true;
      return;
    }
    inFlight.current = true;
    try {
      const [issues, epicStatuses, worktrees] = await Promise.all([
        fetchIssues(projectDir),
        fetchEpicStatuses(projectDir),
        fetchWorktrees(projectDir),
      ]);
      const worktreeByIssue = matchWorktrees(worktrees, issues.map((i) => i.id));
      dispatch({type: 'data', issues, epicStatuses, worktreeByIssue, at: Date.now()});
    } catch (error) {
      dispatch({
        type: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      inFlight.current = false;
      if (pending.current) {
        pending.current = false;
        refreshRef.current();
      }
    }
  }, [projectDir]);
  refreshRef.current = () => void refresh();

  useEffect(() => {
    void refresh();
    return watchBeads(beadsDir, () => refreshRef.current());
  }, [beadsDir, refresh]);

  // re-render after the ● markers expire so they visibly fade
  useEffect(() => {
    if (state.changedAt.size === 0) return;
    const timer = setTimeout(() => setTick((x) => x + 1), CHANGED_MARK_MS + 250);
    return () => clearTimeout(timer);
  }, [state.lastRefresh, state.changedAt.size]);

  const byId = useMemo(
    () => new Map(state.issues.map((i) => [i.id, i])),
    [state.issues],
  );
  const epicById = useMemo(
    () => new Map(state.epicStatuses.map((e) => [e.epic.id, e])),
    [state.epicStatuses],
  );

  const rows: Row[] = useMemo(() => {
    if (state.view === 'tasks') {
      return buildTreeRows(state.issues, {
        showClosed: state.showClosed,
        status: state.statusFilter,
        search: state.search,
      });
    }
    if (state.view === 'activity') {
      return buildActivityRows(state.issues, state.search);
    }
    return state.epicStatuses
      .filter((e) =>
        matchesFilter(e.epic, {showClosed: true, status: null, search: state.search}),
      )
      .sort((a, b) => compareIssues(a.epic, b.epic))
      .map((e) => ({issue: e.epic, depth: 0}));
  }, [state.issues, state.epicStatuses, state.view, state.showClosed, state.statusFilter, state.search]);

  const rowIds = useMemo(() => rows.map((r) => r.issue.id), [rows]);
  const selectedId =
    state.selectedId && rowIds.includes(state.selectedId)
      ? state.selectedId
      : rowIds[0] ?? null;
  const selected = selectedId ? byId.get(selectedId) ?? epicById.get(selectedId)?.epic : undefined;

  const comments = useComments(projectDir, selected);

  // layout: header(1) + tabs(1) + main + footer(1); panes lose 2 to borders
  const mainHeight = Math.max(4, termRows - 3);
  const innerHeight = mainHeight - 2;
  const listWidth = Math.max(30, Math.min(70, Math.floor(columns * 0.45)));
  const detailWidth = Math.max(20, columns - listWidth);
  const detailInnerWidth = detailWidth - 4;
  const halfPage = Math.max(1, Math.floor(innerHeight / 2));

  const detailLines = useMemo(
    () =>
      selected
        ? buildDetailLines(
            selected,
            {
              issues: state.issues,
              byId,
              epicStatus: epicById.get(selected.id),
              worktree: state.worktreeByIssue.get(selected.id),
              comments,
            },
            detailInnerWidth,
          )
        : [],
    [selected, state.issues, byId, epicById, state.worktreeByIssue, comments, detailInnerWidth],
  );
  const detailMaxScroll = Math.max(0, detailLines.length - innerHeight + 1);

  const now = Date.now();
  const changedIds = useMemo(() => {
    const set = new Set<string>();
    for (const [id, at] of state.changedAt) {
      if (now - at <= CHANGED_MARK_MS) set.add(id);
    }
    return set;
  }, [state.changedAt, now]);

  useInput((input, key) => {
    if (state.searchInput !== null) {
      if (key.return) dispatch({type: 'searchCommit'});
      else if (key.escape) dispatch({type: 'searchCancel'});
      else if (key.backspace || key.delete) {
        dispatch({type: 'searchType', value: state.searchInput.slice(0, -1)});
      } else if (input && !key.ctrl && !key.meta) {
        dispatch({type: 'searchType', value: state.searchInput + input});
      }
      return;
    }

    if (input === 'q') {
      exit();
      return;
    }

    // Detail scrolling is always available (Ctrl+d/Ctrl+u), no modal focus.
    if (key.ctrl && input === 'd') dispatch({type: 'scrollDetail', delta: halfPage, max: detailMaxScroll});
    else if (key.ctrl && input === 'u') dispatch({type: 'scrollDetail', delta: -halfPage, max: detailMaxScroll});
    else if (input === 'j' || key.downArrow) dispatch({type: 'move', delta: 1, rowIds});
    else if (input === 'k' || key.upArrow) dispatch({type: 'move', delta: -1, rowIds});
    else if (key.pageDown) dispatch({type: 'move', delta: innerHeight - 1, rowIds});
    else if (key.pageUp) dispatch({type: 'move', delta: -(innerHeight - 1), rowIds});
    else if (input === 'g') dispatch({type: 'move', delta: Number.NEGATIVE_INFINITY, rowIds});
    else if (input === 'G') dispatch({type: 'move', delta: Number.POSITIVE_INFINITY, rowIds});
    else if (input === '1') dispatch({type: 'view', view: 'tasks'});
    else if (input === '2') dispatch({type: 'view', view: 'epics'});
    else if (input === '3') dispatch({type: 'view', view: 'activity'});
    else if (key.tab) dispatch({type: 'view', view: nextView(state.view)});
    else if (input === 'f') dispatch({type: 'cycleFilter'});
    else if (input === 'c') dispatch({type: 'toggleClosed'});
    else if (input === '/') dispatch({type: 'searchStart'});
    else if (input === 'r') refreshRef.current();
  });

  const filterBits: string[] = [];
  if (state.statusFilter) filterBits.push(`status: ${state.statusFilter}`);
  if (state.showClosed) filterBits.push('+closed');
  if (state.search) filterBits.push(`szukaj: "${state.search}"`);

  return (
    <Box flexDirection="column" width={columns} height={termRows}>
      <Header
        projectName={projectName}
        issues={state.issues}
        lastRefresh={state.lastRefresh}
        error={state.error}
      />
      <Box paddingX={1} justifyContent="space-between">
        <Text>
          {VIEW_LABELS.map(({view, label}) => (
            <Text key={view}>
              {view === state.view ? (
                <Text bold color="black" backgroundColor="cyan">
                  {' '}{label}{' '}
                </Text>
              ) : (
                <Text dimColor> {label} </Text>
              )}
              {' '}
            </Text>
          ))}
        </Text>
        <Text color="yellow">{filterBits.join(' · ')}</Text>
      </Box>
      <Box height={mainHeight}>
        <Box
          width={listWidth}
          borderStyle="round"
          borderColor="cyan"
          paddingX={0}
          flexDirection="column"
        >
          {state.loaded ? (
            <IssueList
              rows={rows}
              selectedId={selectedId}
              changedIds={changedIds}
              worktreeByIssue={state.worktreeByIssue}
              height={innerHeight}
              epicById={state.view === 'epics' ? epicById : undefined}
              showAge={state.view === 'activity'}
            />
          ) : (
            <Box height={innerHeight} alignItems="center" justifyContent="center">
              <Text dimColor>ładowanie…</Text>
            </Box>
          )}
        </Box>
        <Box
          width={detailWidth}
          borderStyle="round"
          borderColor="gray"
          paddingX={1}
          flexDirection="column"
        >
          <TaskDetail
            lines={detailLines}
            scroll={state.detailScroll}
            height={innerHeight}
          />
        </Box>
      </Box>
      <Box paddingX={1}>
        {state.searchInput !== null ? (
          <Text>
            <Text color="cyan">szukaj: </Text>
            {state.searchInput}
            <Text inverse> </Text>
            <Text dimColor>  (enter zatwierdź · esc wyczyść)</Text>
          </Text>
        ) : (
          <Text dimColor wrap="truncate-end">
            j/k ruch · ^d/^u przewiń szczegóły · tab/1-3 widok · f filtr · c ukończone · / szukaj ·
            r odśwież · q wyjście
          </Text>
        )}
      </Box>
    </Box>
  );
}
