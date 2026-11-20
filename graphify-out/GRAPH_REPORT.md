# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 47 files · ~4,136 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 153 nodes · 239 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c8fce87d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- dependencies
- tsconfig.json
- scripts
- package.json
- Leccion.astro
- esquemas.ts
- Concurso Docente Abierto
- leer-contenido.ts
- vitest
- LICENSE-CONTENIDO.md
- fechas.ts
- etapas.mdx

## God Nodes (most connected - your core abstractions)
1. `vitest` - 9 edges
2. `scripts` - 7 edges
3. `astro` - 7 edges
4. `@playwright/test` - 6 edges
5. `Sitio` - 5 edges
6. `estadoCierre()` - 5 edges
7. `enlace()` - 5 edges
8. `listar()` - 5 edges
9. `AlertaFormacion()` - 4 edges
10. `textoCierre()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `AlertaFormacion()` --calls--> `textoCierre()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/alerta.ts
- `AlertaFormacion()` --calls--> `estadoCierre()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/fechas.ts
- `AlertaFormacion()` --calls--> `fechaColombia()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/fechas.ts

## Import Cycles
- None detected.

## Communities (12 total, 2 thin omitted)

### Community 0 - "dependencies"
Cohesion: 0.14
Nodes (11): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, astro, @astrojs/mdx, @astrojs/preact (+3 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check, dev, preview, test, test:e2e

### Community 3 - "package.json"
Cohesion: 0.10
Nodes (20): devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0, @playwright/test@^1.65.1, @types/node@^24.19.2, typescript@^6.0.3, yaml@^2.9.1, engines (+12 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.12
Nodes (13): href, Props, enlaces, CONCURSO, Sitio, SITIO, Props, Props (+5 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.10
Nodes (22): Props, collections, fuentes, lecciones, camposPieza, COMPONENTES, CONTEXTOS, ELABORADO_CON (+14 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "leer-contenido.ts"
Cohesion: 0.39
Nodes (5): idDe(), leerFrontmatter(), leerYaml(), listar(), Registro

### Community 8 - "vitest"
Cohesion: 0.40
Nodes (4): vitest@^5.1.1, vitest, PiezaAporte, urlAporte()

### Community 10 - "fechas.ts"
Cohesion: 0.26
Nodes (12): AlertaFormacion(), Props, TEXTO_REGLA_FORMACION, textoCierre(), aUTC(), diasEntre(), EstadoCierre, estadoCierre() (+4 more)

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 69 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `dependencies`, `package.json`, `Leccion.astro`, `esquemas.ts`, `fechas.ts`?**
  _High betweenness centrality (0.172) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.14166666666666666 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `dependencies` to `package.json`, `esquemas.ts`?**
  _High betweenness centrality (0.136) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.11576354679802955 - nodes in this community are weakly interconnected._