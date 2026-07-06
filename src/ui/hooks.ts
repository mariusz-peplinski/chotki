import {useEffect, useReducer, useRef, useState} from 'react';
import {useStdout} from 'ink';
import {fetchIssueWithComments} from '../beads/bd.js';
import type {Comment, Issue} from '../beads/types.js';

export function useTermSize(): {columns: number; rows: number} {
  const {stdout} = useStdout();
  const [size, setSize] = useState({
    columns: stdout.columns ?? 80,
    rows: stdout.rows ?? 24,
  });
  useEffect(() => {
    const onResize = () =>
      setSize({columns: stdout.columns ?? 80, rows: stdout.rows ?? 24});
    stdout.on('resize', onResize);
    return () => {
      stdout.off('resize', onResize);
    };
  }, [stdout]);
  return size;
}

/**
 * Lazily fetch comment bodies for the selected issue, debounced so cursoring
 * through the list doesn't spawn a bd process per row. Cached per
 * id@updated_at, so an edited issue refetches while untouched ones don't.
 */
export function useComments(
  projectDir: string,
  issue: Issue | undefined,
): Comment[] | 'loading' | undefined {
  const cache = useRef(new Map<string, Comment[]>());
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const key = issue ? `${issue.id}@${issue.updated_at}` : undefined;
  const wanted = issue !== undefined && (issue.comment_count ?? 0) > 0;

  useEffect(() => {
    if (!key || !wanted || cache.current.has(key)) return;
    const id = issue!.id;
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchIssueWithComments(projectDir, id)
        .then((full) => {
          if (cancelled) return;
          if (cache.current.size > 200) cache.current.clear();
          cache.current.set(key, full?.comments ?? []);
          bump();
        })
        .catch(() => {
          if (!cancelled) {
            cache.current.set(key, []);
            bump();
          }
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, wanted, projectDir]);

  if (!key || !wanted) return undefined;
  return cache.current.get(key) ?? 'loading';
}
