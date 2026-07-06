import type {Comment, EpicStatus, Issue} from '../beads/types.js';
import {blockedBy, blocks} from '../beads/tree.js';
import type {Worktree} from '../git/worktrees.js';
import {timeAgo, wrapText} from '../util/text.js';
import {statusColor, statusSymbol} from './theme.js';

export interface DetailLine {
  text: string;
  color?: string;
  bold?: boolean;
  dim?: boolean;
}

export interface DetailContext {
  issues: Issue[];
  byId: Map<string, Issue>;
  epicStatus?: EpicStatus;
  worktree?: Worktree;
  comments?: Comment[] | 'loading';
}

export function buildDetailLines(
  issue: Issue,
  ctx: DetailContext,
  width: number,
): DetailLine[] {
  const out: DetailLine[] = [];
  const push = (text: string, style: Omit<DetailLine, 'text'> = {}) => {
    for (const line of wrapText(text, width)) out.push({text: line, ...style});
  };
  const section = (label: string) => {
    out.push({text: ''});
    out.push({text: `── ${label} ${'─'.repeat(Math.max(0, width - label.length - 4))}`, dim: true});
  };

  push(issue.title, {bold: true});
  out.push({
    text: `${issue.id} · ${issue.issue_type} · P${issue.priority} · ${statusSymbol(issue.status)} ${issue.status}`,
    color: statusColor(issue.status),
  });

  const meta: string[] = [];
  if (issue.assignee) meta.push(`przypisane: ${issue.assignee}`);
  else if (issue.owner) meta.push(`owner: ${issue.owner}`);
  if (issue.estimated_minutes) meta.push(`est. ${issue.estimated_minutes}min`);
  meta.push(`zmiana ${timeAgo(issue.updated_at)} temu`);
  if (issue.closed_at) meta.push(`zamknięte ${timeAgo(issue.closed_at)} temu`);
  push(meta.join(' · '), {dim: true});

  if (issue.labels?.length) {
    push(`labels: ${issue.labels.join(', ')}`, {color: 'cyan'});
  }

  if (ctx.epicStatus) {
    const {closed_children, total_children} = ctx.epicStatus;
    const barWidth = 20;
    const filled = total_children > 0 ? Math.round((closed_children / total_children) * barWidth) : 0;
    out.push({
      text: `postęp: [${'█'.repeat(filled)}${'░'.repeat(barWidth - filled)}] ${closed_children}/${total_children}`,
      color: 'green',
    });
  }

  if (ctx.worktree) {
    section('worktree');
    push(ctx.worktree.path, {color: 'greenBright'});
    if (ctx.worktree.branch) push(`branch: ${ctx.worktree.branch}`, {color: 'green'});
  }

  if (issue.description?.trim()) {
    section('opis');
    push(issue.description);
  }
  if (issue.acceptance_criteria?.trim()) {
    section('acceptance criteria');
    push(issue.acceptance_criteria);
  }
  if (issue.notes?.trim()) {
    section('notatki');
    push(issue.notes);
  }

  const blockers = blockedBy(issue, ctx.byId);
  if (blockers.length > 0) {
    section('zablokowane przez');
    for (const b of blockers) push(`⊘ ${b.id} ${b.title}`, {color: statusColor(b.status)});
  }
  const blocking = blocks(issue, ctx.issues);
  if (blocking.length > 0) {
    section('blokuje');
    for (const b of blocking) push(`→ ${b.id} ${b.title}`, {color: statusColor(b.status)});
  }

  const count = issue.comment_count ?? 0;
  if (count > 0) {
    section(`komentarze (${count})`);
    if (ctx.comments === 'loading' || ctx.comments === undefined) {
      push('… ładowanie komentarzy', {dim: true});
    } else {
      for (const c of ctx.comments) {
        push(`${c.author} · ${timeAgo(c.created_at)} temu`, {color: 'cyan'});
        push(c.text);
        out.push({text: ''});
      }
    }
  }

  return out;
}
