# AGENTS.md

Bun + TypeScript CLI for weather lookups via Open-Meteo. Early stage: `index.ts` is still the `bun init` placeholder, so most features are yet to be built.

## Source of truth

- `README.md` is the product spec (written in Spanish). Keep the menu text and user-facing output in Spanish and match the menu layout it shows.
- Required flow is two API calls: Open-Meteo geocoding (`geocoding-api.open-meteo.com/v1/search`, `language=es`) to resolve lat/lon, then `api.open-meteo.com/v1/forecast` for weather.
- No storage layer exists yet, though the README requires a persisted default city and city list. Location/format is unspecified — ask before picking one.

## Commands

Uses Bun only (`bun.lock` is the lockfile, `bun.lock` text format). Do not use npm/pnpm/yarn or create a `package-lock.json`/`yarn.lock`.

```bash
bun install              # install deps
bun run index.ts         # run the CLI
bun run typecheck        # = bun check, the project's type checker
bun check index.ts       # focused check of one file + its imports
bun test                 # no tests exist yet
bun build --compile ./index.ts --outfile dist/weather   # standalone binary
```

- `typecheck` runs `bun check`, not `tsc`: Bun 1.4's built-in checker on TypeScript 7 (peer dep `typescript: ^7`). Don't substitute `tsc --noEmit` or hand-install TypeScript.
- Build output belongs in `dist/` or `out/` (git-ignored).

## Conventions

- `tsconfig.json` is strict with `noUncheckedIndexedAccess` (array access is `T | undefined` — narrow before use), `verbatimModuleSyntax` (use `import type` for type-only imports), and `allowImportingTsExtensions` (`.ts` extensions in imports are expected).
- `index.ts` is the declared entrypoint (`package.json` `module`); no `bin` field yet.
- Commit messages follow Conventional Commits (e.g. `feat(build): first commit`).
