# chotki

A live terminal viewer for [beads](https://github.com/steveyegge/beads) (`bd`)
tasks — beads on a string, hence *chotki*. Built with Node + Ink. Read-only:
`bd` stays the only writer.

```
chotki                # project from the current directory (searches up for .beads)
chotki -C <dir>       # an explicit project
```

## What it shows

- **Tasks** — an epic → child tree with statuses (`○ ▶ ⊘ ⋯ ✓`), priorities, and a
  `●` marker on issues that changed in the last few seconds.
- **Epics** — `closed/total` child progress from `bd epic status`.
- **Activity** — everything (including closed) by most recent change.
- **Detail pane** — description, acceptance criteria, labels, dependencies (blocks /
  blocked by), comments (loaded lazily), and a matched **git worktree** (by the bead
  ID in the branch or directory name, e.g. branch `proj-a1.2-fix` → bead `proj-a1.2`).

Refreshing: `fs.watch` on `.beads/` (bd touches `last-touched` on every mutation)
with a 300 ms debounce plus a 10 s interval fallback; all data comes through
`bd --json`.

## Keys

| Key | Action |
| --- | --- |
| `j/k` `↑/↓` `PgUp/PgDn` `g/G` | move in the list |
| `Ctrl+d` / `Ctrl+u` | scroll the detail pane (always active, no mode) |
| `1` `2` `3` / `tab` | views: tasks / epics / activity |
| `f` | cycle the status filter |
| `c` | show / hide closed |
| `/` | search by title and ID (`enter` applies, `esc` clears) |
| `r` | manual refresh |
| `q` | quit |

## Requirements

- Node ≥ 22
- [`bd`](https://github.com/steveyegge/beads) on your `PATH`

## Install

```
npm install -g chotki
```

## Development

```
npm install
npm run build     # tsc → dist/
npm test          # vitest; the e2e test uses a local .beads database and the real bd
npm install -g .  # install globally from source
```

The `.beads/` directory in this repo (when present) is a throwaway dev database
that the e2e test drives; it is gitignored.

## License

MIT
