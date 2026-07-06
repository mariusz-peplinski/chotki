#!/usr/bin/env node
import path from 'node:path';
import {parseArgs} from 'node:util';
import {render} from 'ink';
import {discoverProject} from './beads/discover.js';
import {App} from './ui/App.js';

const HELP = `chotki — live viewer for beads (bd) tasks

Usage:
  chotki [dir]           view the project's .beads (default: current directory)
  chotki -C <dir>        same, for an explicit directory

Keys:
  j/k ↑/↓     move in the list       1/2/3, tab   views (tasks/epics/activity)
  ^d/^u       scroll the detail pane f            cycle status filter
  PgUp/PgDn   page the list · g/G    c            show/hide closed
  /           search                 r            manual refresh
  q           quit

Options:
  -C, --dir <dir>   project to watch
  -h, --help        this help
  -V, --version     version
`;

const VERSION = '0.1.0';

let values: {dir?: string; help?: boolean; version?: boolean};
let positionals: string[];
try {
  ({values, positionals} = parseArgs({
    options: {
      dir: {type: 'string', short: 'C'},
      help: {type: 'boolean', short: 'h'},
      version: {type: 'boolean', short: 'V'},
    },
    allowPositionals: true,
  }));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  console.error(HELP);
  process.exit(2);
}

if (values.help) {
  console.log(HELP);
  process.exit(0);
}
if (values.version) {
  console.log(VERSION);
  process.exit(0);
}

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('chotki requires an interactive terminal (TTY).');
  process.exit(1);
}

const startDir = values.dir ?? positionals[0] ?? process.cwd();
const project = discoverProject(startDir);
if (!project) {
  console.error(
    `No .beads directory found in "${path.resolve(startDir)}" or any parent.\n` +
      `Run chotki inside a beads project, or point it at one: chotki -C <dir>.`,
  );
  process.exit(1);
}

// alternate screen buffer: full-screen TUI without trashing the scrollback
const enterAltScreen = '\u001B[?1049h\u001B[H';
const leaveAltScreen = '\u001B[?1049l';
process.stdout.write(enterAltScreen);
const restore = () => process.stdout.write(leaveAltScreen);
process.on('exit', restore);

const app = render(
  <App
    projectDir={project.projectDir}
    beadsDir={project.beadsDir}
    projectName={path.basename(project.projectDir)}
  />,
  {exitOnCtrlC: true},
);

await app.waitUntilExit();
