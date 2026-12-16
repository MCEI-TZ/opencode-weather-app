# AGENTS.md

Bun + TypeScript CLI for weather lookups via Open-Meteo. Spanish UI; the menu and features follow `README.md`.

## Source of truth

- `README.md` is the product spec (written in Spanish). Keep the menu text and user-facing output in Spanish and match the menu layout it shows.
- Required flow is two API calls: Open-Meteo geocoding (`geocoding-api.open-meteo.com/v1/search`, `language=es`) to resolve lat/lon, then `api.open-meteo.com/v1/forecast` for weather.
- Persistence lives in `src/storage/store.ts` (cities/default city in `src/storage/citiesStorage.ts`, settings in `src/storage/settingsStorage.ts`): `$XDG_CONFIG_HOME/weather-cli/config.json` (fallback `~/.config/weather-cli/config.json`) with shape `{ defaultCityId, cities, settings: { unit, theme } }`. Writes are atomic and corrupt JSON is backed up to `config.json.bak` before regenerating.

## Commands

Uses Bun only (`bun.lock` is the lockfile, `bun.lock` text format). Do not use npm/pnpm/yarn or create a `package-lock.json`/`yarn.lock`.

```bash
bun install              # install deps
bun run index.ts         # run the CLI
bun run typecheck        # = bun check, the project's type checker
bun check index.ts       # focused check of one file + its imports
bun run lint             # = eslint ., normative review with ESLint
bun test tests           # automated tests (all test files live in tests/)
bun run test:coverage    # run tests with Bun coverage report
bun run build            # runs tests first, then compiles dist/weather (build stops if tests fail)
bun run build:release    # runs tests first, then cross-compiles the 7 release binaries into dist/
```

- `typecheck` runs `bun check`, not `tsc`: Bun 1.4's built-in checker on TypeScript 7 (peer dep `typescript: ^7`). Don't substitute `tsc --noEmit` or hand-install TypeScript.
- Build output belongs in `dist/` or `out/` (git-ignored).
- `bun run build:release` (`scripts/build-release.ts`) cross-compiles `index.ts` for 7 targets: Linux x64/arm64 glibc, Linux x64/arm64 musl, macOS x64/arm64 and Windows x64 (`.exe`). Output names follow `weather-<platform>` (`outfileNameFor`).
- Releases are driven by `.github/workflows/release.yml`: it triggers on `push` to `main` changing `package.json` or manually (`workflow_dispatch`), reads `version` from `package.json`, skips when tag `v<version>` already exists, and creates tag + GitHub Release with the 7 binaries via `softprops/action-gh-release@v3` and direct `git tag`/`git push`. Requires `contents: write`. Bun version pin in the workflow is `1.4.5`.

## Normativa de código

- Escribe código fácil de leer y entender para programadores de cualquier nivel: nombres claros, funciones cortas y flujo directo.
- Evita tecnicismos innecesarios y operaciones demasiado complejas o rebuscadas. Si una función se vuelve difícil de seguir, divídela o simplifícala.
- Sigue las reglas de ESLint (`bun run lint`) y aplica SOLID/KISS cuando aporte claridad, sin sobrecomplicar la estructura.
- No realices ningún commit hasta que el usuario lo apruebe explícitamente.

## Conventions

- `tsconfig.json` is strict with `noUncheckedIndexedAccess` (array access is `T | undefined` — narrow before use), `verbatimModuleSyntax` (use `import type` for type-only imports), and `allowImportingTsExtensions` (`.ts` extensions in imports are expected).
- All tests live in `tests/` and mirror the project structure: `tests/actions/`, `tests/api/`, `tests/presentation/`, `tests/storage/`, `tests/utils/` and `tests/scripts/` (shared helpers in `tests/helpers/`). Keep each `*.test.ts` next to its mirrored source module name (for example `src/actions/addCity.ts` ↔ `tests/actions/addCity.test.ts`).
- `index.ts` is the declared entrypoint (`package.json` `module`); no `bin` field yet.
- Modules follow `references/architecture.md`: `src/actions/` (user actions: weather, forecast, add/remove city, default city, city list, settings), `src/presentation/` (menu rendering and arrow-key selector, weather/forecast output, buffered line reader, screen clearing, app context), `src/storage/` (JSON store plus city and settings normalization), `src/types/` (global types), `src/api/` (Open-Meteo geocoding, weather and HTTP helpers), `src/utils/` (themes/colors, formatting, constants, errors, parsing helpers, WMO codes in Spanish). `bun run build` also generates `dist/weather-cli.desktop` via `scripts/generate-launcher.ts`.
- Commit messages follow Conventional Commits (e.g. `feat(build): first commit`).
