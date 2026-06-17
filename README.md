# STable Demo

A standalone, runnable copy of the `<STable/>` reusable table component lifted from
the ATS `admin-panel`, with a self-contained example.

## Run it

```bash
cd ~/stable-table-demo
npm install      # already done if you received this with node_modules
npm run dev      # http://localhost:5173
npm run build    # type-check (tsc -b) + production bundle into dist/
```

## What the example shows (`src/App.tsx`)

The demo renders a 47-row candidate table backed by a fake "server"
(`fetchCandidates`) that applies search + sort + pagination with a small delay —
the same shape you'd use against a real API. It exercises every STable feature:

- **Per-column search** — the search icon opens a different control depending on
  the column's `searchConfig`:
  - `Name` → free-text input (`searchable: true`, no `searchConfig`)
  - `Salary` → dual-range slider (`searchConfig: { min, max }`)
  - `Status` → combobox dropdown (`searchConfig: { list }`)
- **Sorting** — click the `Name` / `Experience` / `Salary` headers (`sortable: true`).
  Cycles asc → desc → off.
- **Column resizing** — drag the right edge of any header.
- **Row selection** — per-row checkboxes plus a header "select all".
- **Pagination** — offset-based via `currentPage` / `setCurrentPage` / `totalPages`.
- **Loading overlay**, **empty state**, and an `onRowClick` handler (logs to console).

State the parent owns (and STable drives via callbacks): `page`, `sortConfig`,
`searchConfig`, `selectedRows`.

## Layout

```
src/
  App.tsx                     # the example page
  main.tsx                    # React entry
  index.css                   # Tailwind v4 + theme tokens (CSS variables)
  lib/utils.ts                # cn() helper (clsx + tailwind-merge)
  components/
    empty-state.tsx           # "No results" visual used by STable
    table/
      stable.tsx              # the STable component (verbatim copy)
      stable.css              # row / resizer styles
    ui/                       # shadcn/ui primitives STable depends on
      button, checkbox, command, context-menu, input,
      popover, range, select, skeleton, spinner
```

## Notes

- `ui/command.tsx` is trimmed: the original also exported a `CommandDialog`
  (wrapping the menu in a Dialog). STable only uses the inline pieces, so the
  Dialog-based variant — and its `dialog.tsx` dependency — was dropped.
- The theme tokens (`--primary`, `--card`, `--muted-foreground`, etc.) in
  `index.css` are copied from the admin panel so colors match the real app.
  Both light and a `.dark` theme are defined; add `class="dark"` to `<html>` to
  switch.
- This is a faithful copy — to pull future fixes, re-copy
  `admin-panel/src/components/table/stable.{tsx,css}`.
