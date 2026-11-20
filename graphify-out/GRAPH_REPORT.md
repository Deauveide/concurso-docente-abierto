# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 42 files · ~3,088 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 134 nodes · 196 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d94786a0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- dependencies
- tsconfig.json
- scripts
- package.json
- rutas.ts
- esquemas.ts
- Concurso Docente Abierto
- leer-contenido.ts
- Base.astro
- LICENSE-CONTENIDO.md
- Leccion.astro
- etapas.mdx

## God Nodes (most connected - your core abstractions)
1. `vitest` - 8 edges
2. `scripts` - 7 edges
3. `astro` - 7 edges
4. `@playwright/test` - 5 edges
5. `Sitio` - 5 edges
6. `listar()` - 5 edges
7. `esquemaLeccion` - 4 edges
8. `esquemaFuente` - 4 edges
9. `formatearFecha()` - 4 edges
10. `unirRuta()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `vitest@^5.1.1` --declares--> `vitest`  [EXTRACTED]
  package.json → package.json  _Bridges community 3 → community 10_

## Import Cycles
- None detected.

## Communities (12 total, 2 thin omitted)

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
Cohesion: 0.10
Nodes (21): devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0, @playwright/test@^1.65.1, @types/node@^24.19.2, typescript@^6.0.3, vitest@^5.1.1, yaml@^2.9.1 (+13 more)

### Community 4 - "rutas.ts"
Cohesion: 0.24
Nodes (4): enlaces, enlace(), unirRuta(), lecciones

### Community 5 - "esquemas.ts"
Cohesion: 0.12
Nodes (20): collections, fuentes, lecciones, camposPieza, COMPONENTES, CONTEXTOS, ELABORADO_CON, esquemaFicha (+12 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "leer-contenido.ts"
Cohesion: 0.39
Nodes (5): idDe(), leerFrontmatter(), leerYaml(), listar(), Registro

### Community 8 - "Base.astro"
Cohesion: 0.21
Nodes (7): href, Props, Sitio, SITIO, Props, PiezaAporte, urlAporte()

### Community 10 - "Leccion.astro"
Cohesion: 0.20
Nodes (8): vitest, Props, Props, Props, Fuente, Leccion, formatearFecha(), formato

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 63 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `astro` connect `dependencies` to `Leccion.astro`, `package.json`, `esquemas.ts`?**
  _High betweenness centrality (0.188) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Leccion.astro` to `Base.astro`, `package.json`, `rutas.ts`, `esquemas.ts`?**
  _High betweenness centrality (0.165) - this node is a cross-community bridge._
- **Should `esquemas.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11594202898550725 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._