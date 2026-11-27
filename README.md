# chotki

A live terminal viewer for [beads](https://github.com/gastownhall/beads) (`bd`)
issues: the epic and task tree, epic progress, recent activity, and the git
worktree each task is being worked on in.

![chotki showing the task tree of a demo project, with the selected task's worktree, acceptance criteria and agent comments in the detail pane](docs/chotki-tasks.png)

*A demo project with two agents at work. Each has its own worktree (🌲), and
the P0 bug at the top was just picked up (`●`).*

Beads is an issue tracker built for coding agents: it lives in the repository,
and agents such as Claude Code and Codex use the `bd` CLI to create, claim,
update and close their own tasks. Agents get by with `bd list` and `bd show`.
chotki is for the person watching several of them at once: keep it open in a
terminal next to the agents and it shows which tasks are in progress, what
blocks what, what changed in the last few seconds, and which worktree and
branch belongs to which task.

- **Live.** It watches `.beads/` and reloads after every `bd` write (300 ms
  debounce), with a 10 s poll as a fallback. An issue whose `updated_at`
  changed since the previous refresh gets a `●` marker for 10 seconds.
- **Read-only.** It only runs `bd list`, `bd epic status`, `bd show` (all with
  `--json`) and `git worktree list`. `bd` stays the only writer.
- **Worktree-aware.** A git worktree whose branch or directory name contains a
  bead ID is attached to that issue: branch `link-7mx.1-token-bucket` belongs
  to `link-7mx.1`. When IDs overlap, the longest match wins, so a subtask beats
  its epic.
- **Hierarchical.** Children are nested under their epic and sorted by status
  (in progress, blocked, open, deferred, closed), then priority, then most
  recent update. Search keeps the parents of matching issues visible.

The name: chotki are prayer beads on a string.

## Requirements

- Node.js 22 or newer
- `bd` on your `PATH`, for example `npm install -g @beads/bd` (see the
  [beads README](https://github.com/gastownhall/beads) for other ways to
  install it). Tested with bd 1.1.0.
- git, optionally, for the worktree matching

## Install

```
npm install -g chotki
```

## Usage

```
chotki                   # the project in the current directory or a parent
chotki path/to/project   # same as: chotki -C path/to/project
chotki --help
chotki --version
```

chotki walks up from the starting directory to the first `.beads` directory
that holds a project database (`issues.jsonl`, `config.yaml` or
`metadata.json`), so bd's global `~/.beads` is not mistaken for a project. It
needs an interactive terminal and draws in the alternate screen, so quitting
leaves your scrollback as it was. There is no configuration file.

### Views

- **1 Tasks**: the epic → child tree. Closed issues are hidden until you
  press `c`.
- **2 Epics**: the epics that `bd epic status` reports (it leaves closed ones
  out), each with a `closed/total` progress bar.
- **3 Activity**: all issues, closed included, most recently updated first,
  with the age of the last change.

The detail pane on the right shows the selected issue: type, priority, status,
assignee, labels, epic progress, the matched worktree and branch, description,
acceptance criteria, notes, what it is blocked by, what it blocks, and its
comments. Comments are fetched only for the selected issue.

![The activity view of the same demo project, listing issues by the time of their last change](docs/chotki-activity.png)

### Keys

| Key | Action |
| --- | --- |
| `j` `k` / `↓` `↑` | move the selection |
| `PgDn` `PgUp` | move by a page |
| `g` `G` | first / last issue |
| `Ctrl+d` `Ctrl+u` | scroll the detail pane by half a page |
| `1` `2` `3`, `Tab` | Tasks / Epics / Activity, `Tab` cycles |
| `f` | status filter: all, in progress, blocked, open, deferred (Tasks view) |
| `c` | show or hide closed issues (Tasks view) |
| `/` | search titles and IDs; `Enter` applies, `Esc` clears |
| `r` | refresh now |
| `q`, `Ctrl+c` | quit |

Status symbols: `○` open, `▶` in progress, `⊘` blocked, `⋯` deferred,
`✓` closed. `●` marks a change in the last 10 seconds and 🌲 an issue with a
matched worktree.

## Development

```
git clone https://github.com/mariusz-peplinski/chotki.git
cd chotki
npm ci
npm run build                       # tsc, output in dist/
npm test                            # vitest
node dist/cli.js -C path/to/project # run the local build
```

`npm run dev` runs `tsc --watch`. The end-to-end test in
`test/app.e2e.test.tsx` renders the app against a beads database in the repo
root using the real `bd`, changes an issue with `bd update`, and waits for the
screen to follow. That database is gitignored and the test expects specific
issues in it, so in a fresh clone the test is skipped and the unit tests run
on their own.

## License

MIT, see [LICENSE](LICENSE).
