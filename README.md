# chotki

Żywy podgląd zadań [beads](https://github.com/steveyegge/beads) (`bd`) w terminalu —
czotki do koralików. Node + Ink, read-only: `bd` pozostaje jedynym pisarzem.

```
chotki                # projekt z bieżącego katalogu (szuka .beads w górę)
chotki -C <katalog>   # wskazany projekt
```

## Co pokazuje

- **Zadania** — drzewo epic → dzieci, statusy (`○ ▶ ⊘ ⋯ ✓`), priorytety, oznaczenie `●`
  przy zadaniach zmienionych w ostatnich sekundach.
- **Epiki** — postęp `zamknięte/wszystkie` z `bd epic status`.
- **Aktywność** — wszystko (też zamknięte) wg ostatniej zmiany.
- **Panel szczegółów** — opis, acceptance criteria, labels, zależności (blokuje /
  zablokowane przez), komentarze (doładowywane leniwie), dopasowany **git worktree**
  (po ID beada w nazwie brancha lub katalogu, np. branch `proj-a1.2-fix` → bead `proj-a1.2`).

Odświeżanie: `fs.watch` na `.beads/` (bd dotyka `last-touched` przy każdej mutacji)
z debounce 300 ms + interwał 10 s jako fallback; dane zawsze przez `bd --json`.

## Klawisze

| Klawisz | Akcja |
| --- | --- |
| `j/k` `↑/↓` `PgUp/PgDn` `g/G` | nawigacja po liście |
| `Ctrl+d` / `Ctrl+u` | przewijanie panelu szczegółów (zawsze aktywne, bez trybu) |
| `1` `2` `3` / `tab` | widoki: zadania / epiki / aktywność |
| `f` | cykl filtra statusu |
| `c` | pokaż/ukryj zamknięte |
| `/` | szukanie po tytule i ID (`enter` zatwierdza, `esc` czyści) |
| `r` | ręczne odświeżenie |
| `q` | wyjście |

## Rozwój

```
npm install
npm run build     # tsc → dist/
npm test          # vitest; test e2e używa lokalnej bazy .beads i prawdziwego bd
npm install -g .  # instalacja globalna
```

Katalog `.beads/` w tym repo to baza deweloperska (poligon dla testu e2e).
