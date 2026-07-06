import type {EpicStatus, Issue, IssueStatus} from '../beads/types.js';
import {diffChanged, snapshot} from '../beads/tree.js';
import type {Worktree} from '../git/worktrees.js';

export type View = 'tasks' | 'epics' | 'activity';

export const CHANGED_MARK_MS = 10_000;

const FILTER_CYCLE: (IssueStatus | null)[] = [
  null,
  'in_progress',
  'blocked',
  'open',
  'deferred',
];

export interface State {
  issues: Issue[];
  epicStatuses: EpicStatus[];
  worktreeByIssue: Map<string, Worktree>;
  /** id → epoch ms when a change was noticed (drives the ● live marker) */
  changedAt: Map<string, number>;
  loaded: boolean;
  error: string | null;
  lastRefresh: number | null;
  view: View;
  selectedId: string | null;
  showClosed: boolean;
  statusFilter: IssueStatus | null;
  search: string;
  /** non-null while the user is typing in the search prompt */
  searchInput: string | null;
  detailScroll: number;
}

export const initialState: State = {
  issues: [],
  epicStatuses: [],
  worktreeByIssue: new Map(),
  changedAt: new Map(),
  loaded: false,
  error: null,
  lastRefresh: null,
  view: 'tasks',
  selectedId: null,
  showClosed: false,
  statusFilter: null,
  search: '',
  searchInput: null,
  detailScroll: 0,
};

export type Action =
  | {
      type: 'data';
      issues: Issue[];
      epicStatuses: EpicStatus[];
      worktreeByIssue: Map<string, Worktree>;
      at: number;
    }
  | {type: 'error'; message: string}
  | {type: 'view'; view: View}
  | {type: 'move'; delta: number; rowIds: string[]}
  | {type: 'toggleClosed'}
  | {type: 'cycleFilter'}
  | {type: 'searchStart'}
  | {type: 'searchType'; value: string}
  | {type: 'searchCommit'}
  | {type: 'searchCancel'}
  | {type: 'scrollDetail'; delta: number; max: number};

const VIEW_ORDER: View[] = ['tasks', 'epics', 'activity'];

export function nextView(view: View): View {
  return VIEW_ORDER[(VIEW_ORDER.indexOf(view) + 1) % VIEW_ORDER.length]!;
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'data': {
      const changedAt = new Map(state.changedAt);
      for (const [id, at] of changedAt) {
        if (action.at - at > CHANGED_MARK_MS) changedAt.delete(id);
      }
      if (state.loaded) {
        for (const id of diffChanged(snapshot(state.issues), action.issues)) {
          changedAt.set(id, action.at);
        }
      }
      return {
        ...state,
        issues: action.issues,
        epicStatuses: action.epicStatuses,
        worktreeByIssue: action.worktreeByIssue,
        changedAt,
        loaded: true,
        error: null,
        lastRefresh: action.at,
      };
    }
    case 'error':
      return {...state, error: action.message, loaded: true};
    case 'view':
      if (action.view === state.view) return state;
      return {...state, view: action.view, selectedId: null, detailScroll: 0};
    case 'move': {
      const {rowIds, delta} = action;
      if (rowIds.length === 0) return state;
      const current = state.selectedId ? rowIds.indexOf(state.selectedId) : -1;
      const next =
        current === -1
          ? delta > 0
            ? 0
            : rowIds.length - 1
          : Math.min(rowIds.length - 1, Math.max(0, current + delta));
      return {...state, selectedId: rowIds[next]!, detailScroll: 0};
    }
    case 'toggleClosed':
      return {...state, showClosed: !state.showClosed};
    case 'cycleFilter': {
      const i = FILTER_CYCLE.indexOf(state.statusFilter);
      const statusFilter = FILTER_CYCLE[(i + 1) % FILTER_CYCLE.length]!;
      return {...state, statusFilter};
    }
    case 'searchStart':
      return {...state, searchInput: state.search};
    case 'searchType':
      return {...state, searchInput: action.value};
    case 'searchCommit':
      return {...state, search: state.searchInput ?? '', searchInput: null};
    case 'searchCancel':
      return {...state, searchInput: null, search: ''};
    case 'scrollDetail': {
      const detailScroll = Math.min(
        Math.max(0, state.detailScroll + action.delta),
        Math.max(0, action.max),
      );
      return {...state, detailScroll};
    }
    default:
      return state;
  }
}
