# AGENTS.md

Bun + TypeScript CLI for weather lookups via Open-Meteo. Spanish UI; the menu and features follow `README.md`.

## Source of truth

- `README.md` is the product spec (written in Spanish). Keep the menu text and user-facing output in Spanish and match the menu layout it shows.
- Required flow is two API calls: Open-Meteo geocoding (`geocoding-api.open-meteo.com/v1/search`, `language=es`) to resolve lat/lon, then `api.open-meteo.com/v1/forecast` for weather.
- Persistence lives in `src/storage.ts`: `$XDG_CONFIG_HOME/weather-cli/config.json` (fallback `~/.config/weather-cli/config.json`) with shape `{ defaultCityId, cities, settings: { unit } }`. Writes are atomic and corrupt JSON is backed up to `config.json.bak` before regenerating.

## Commands

Uses Bun only (`bun.lock` is the lockfile, `bun.lock` text format). Do not use npm/pnpm/yarn or create a `package-lock.json`/`yarn.lock`.

```bash
bun install              # install deps
bun run index.ts         # run the CLI
bun run typecheck        # = bun check, the project's type checker
bun check index.ts       # focused check of one file + its imports
bun test                 # unit tests for storage, API mapping and UI formatting
bun run build            # = bun build --compile ./index.ts --outfile dist/weather
```

- `typecheck` runs `bun check`, not `tsc`: Bun 1.4's built-in checker on TypeScript 7 (peer dep `typescript: ^7`). Don't substitute `tsc --noEmit` or hand-install TypeScript.
- Build output belongs in `dist/` or `out/` (git-ignored).

## Conventions

- `tsconfig.json` is strict with `noUncheckedIndexedAccess` (array access is `T | undefined` — narrow before use), `verbatimModuleSyntax` (use `import type` for type-only imports), and `allowImportingTsExtensions` (`.ts` extensions in imports are expected).
- `index.ts` is the declared entrypoint (`package.json` `module`); no `bin` field yet.
- Modules: `src/api.ts` (Open-Meteo), `src/storage.ts` (config), `src/ui.ts` (menu, weather and 7-day forecast formatting), `src/prompt.ts` (buffered line reader that handles EOF), `src/select.ts` (arrow-key radio selector with numbered fallback), `src/theme.ts`/`src/style.ts`/`src/screen.ts` (10 themes, ANSI styling, screen clearing), `src/weatherCode.ts` (WMO codes in Spanish), `src/types.ts`. `bun run build` also generates `dist/weather-cli.desktop` via `scripts/generate-launcher.ts`.
- Commit messages follow Conventional Commits (e.g. `feat(build): first commit`).
