#!/usr/bin/env node
import path from 'node:path';
import {parseArgs} from 'node:util';
import {render} from 'ink';
import {discoverProject} from './beads/discover.js';
import {App} from './ui/App.js';

const HELP = `chotki — żywy podgląd zadań beads (bd)

Użycie:
  chotki [katalog]        podgląd projektu z .beads (domyślnie: bieżący katalog)
  chotki -C <katalog>     jak wyżej

Klawisze:
  j/k ↑/↓     nawigacja po liście    1/2/3, tab   widoki (zadania/epiki/aktywność)
  ^d/^u       przewijanie szczegółów f            filtr statusu
  PgUp/PgDn   strona listy · g/G     c            pokaż/ukryj zamknięte
  /           szukanie               r            odśwież ręcznie
  q           wyjście

Opcje:
  -C, --dir <katalog>   projekt do obserwowania
  -h, --help            ta pomoc
  -V, --version         wersja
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
  console.error('chotki wymaga interaktywnego terminala (TTY).');
  process.exit(1);
}

const startDir = values.dir ?? positionals[0] ?? process.cwd();
const project = discoverProject(startDir);
if (!project) {
  console.error(
    `Nie znaleziono katalogu .beads w "${path.resolve(startDir)}" ani powyżej.\n` +
      `Uruchom chotki w projekcie z beads albo wskaż go: chotki -C <katalog>.`,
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
