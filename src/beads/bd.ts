import {exec, execFile} from 'node:child_process';
import type {EpicStatus, Issue} from './types.js';

const isWindows = process.platform === 'win32';

const EXEC_OPTIONS = {
  windowsHide: true,
  maxBuffer: 256 * 1024 * 1024,
};

/**
 * bd is installed as an npm .cmd shim on Windows, which Node refuses to
 * execFile without a shell, so there the command is built as a single
 * cmd.exe string with quoting done here (double inner quotes).
 */
function quoteForCmd(arg: string): string {
  if (/^[\w.=:@\\/-]+$/.test(arg)) return arg;
  return '"' + arg.replaceAll('"', '""') + '"';
}

export function runBd(args: string[], projectDir: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const callback = (error: Error | null, stdout: string, stderr: string) => {
      if (error) {
        const detail = (stderr || error.message).trim().split('\n')[0];
        reject(new Error(`bd ${args[0]}: ${detail}`));
      } else {
        resolve(stdout);
      }
    };
    if (isWindows) {
      const command = ['bd', ...args.map(quoteForCmd)].join(' ');
      exec(command, {...EXEC_OPTIONS, cwd: projectDir}, callback);
    } else {
      execFile('bd', args, {...EXEC_OPTIONS, cwd: projectDir}, callback);
    }
  });
}

/**
 * bd sometimes prints human-facing warnings before the JSON payload
 * (e.g. "warning: beads.role not configured"). Parse from the first
 * bracket onward.
 */
export function extractJson<T>(raw: string): T {
  const indices = [raw.indexOf('['), raw.indexOf('{')].filter((i) => i >= 0);
  if (indices.length === 0) {
    throw new Error(`bd returned no JSON: ${raw.slice(0, 120).trim()}`);
  }
  return JSON.parse(raw.slice(Math.min(...indices))) as T;
}

export async function fetchIssues(projectDir: string): Promise<Issue[]> {
  const raw = await runBd(['list', '--json', '--all', '-n', '0'], projectDir);
  return extractJson<Issue[]>(raw) ?? [];
}

export async function fetchEpicStatuses(projectDir: string): Promise<EpicStatus[]> {
  try {
    const raw = await runBd(['epic', 'status', '--json'], projectDir);
    const parsed = extractJson<EpicStatus[] | null>(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function fetchIssueWithComments(
  projectDir: string,
  id: string,
): Promise<Issue | undefined> {
  const raw = await runBd(['show', '--id', id, '--json', '--include-comments'], projectDir);
  const parsed = extractJson<Issue[] | Issue>(raw);
  return Array.isArray(parsed) ? parsed[0] : parsed;
}
