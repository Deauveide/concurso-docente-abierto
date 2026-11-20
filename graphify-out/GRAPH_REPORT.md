# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 12 files · ~625 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 64 nodes · 74 edges · 13 communities (7 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `24396011`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- dependencies
- tsconfig.json
- scripts
- package.json
- vitest
- devDependencies
- Concurso Docente Abierto
- @playwright/test
- sitio.ts
- LICENSE-CONTENIDO.md
- typescript@^6.0.3
- yaml@^2.9.1
- engines

## God Nodes (most connected - your core abstractions)
1. `scripts` - 7 edges
2. `astro` - 4 edges
3. `@playwright/test` - 4 edges
4. `Concurso Docente Abierto` - 4 edges
5. `@astrojs/mdx` - 3 edges
6. `@astrojs/preact` - 3 edges
7. `vitest` - 3 edges
8. `unirRuta()` - 3 edges
9. `compilerOptions` - 3 edges
10. `engines` - 2 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (13 total, 6 thin omitted)

### Community 0 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, astro, @astrojs/mdx, @astrojs/preact (+1 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check, dev, preview, test, test:e2e

### Community 3 - "package.json"
Cohesion: 0.33
Nodes (5): license, name, private, type, version

### Community 4 - "vitest"
Cohesion: 0.47
Nodes (4): vitest@^5.1.1, vitest, enlace(), unirRuta()

### Community 5 - "devDependencies"
Cohesion: 0.40
Nodes (5): devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0, @astrojs/check, @axe-core/playwright

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 28 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `vitest` connect `vitest` to `package.json`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `devDependencies` connect `devDependencies` to `package.json`, `vitest`, `@playwright/test`, `typescript@^6.0.3`, `yaml@^2.9.1`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._