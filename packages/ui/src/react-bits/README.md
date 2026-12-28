# Vendored React Bits components

Copied verbatim from the React Bits shadcn registry (TypeScript + Tailwind variants) on 2026-11-02:

| Component | Registry entry |
| --- | --- |
| `ShapeGrid` | `https://reactbits.dev/r/ShapeGrid-TS-TW.json` |
| `CursorGrid` | `https://reactbits.dev/r/CursorGrid-TS-TW.json` |
| `GradientWaves` | `https://reactbits.dev/r/GradientWaves-TS-TW.json` |

The only change is a `// @ts-nocheck` first line (the code is not written for our
`noUncheckedIndexedAccess` setting). They are excluded from ESLint and Prettier so updates can be re-copied as-is
(`npx shadcn@latest add @react-bits/<Name>-TS-TW`). Do not import them directly in apps — use the
themed wrappers in `src/components/backgrounds/`. React Bits is licensed MIT + Commons Clause, see
[`LICENSE.md`](LICENSE.md): it may be part of an application, but not be redistributed on its own.
