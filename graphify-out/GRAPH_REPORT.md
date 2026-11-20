# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 26 files · ~1,580 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 100 nodes · 130 edges · 13 communities (11 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e60c40c2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- dependencies
- tsconfig.json
- scripts
- package.json
- vitest
- esquemas.ts
- Concurso Docente Abierto
- leer-contenido.ts
- sitio.ts
- LICENSE-CONTENIDO.md
- integridad.test.ts
- content.config.ts
- esquemas.test.ts

## God Nodes (most connected - your core abstractions)
1. `scripts` - 7 edges
2. `astro` - 6 edges
3. `vitest` - 5 edges
4. `listar()` - 5 edges
5. `@playwright/test` - 4 edges
6. `esquemaFuente` - 4 edges
7. `leerYaml()` - 4 edges
8. `leerFrontmatter()` - 4 edges
9. `Concurso Docente Abierto` - 4 edges
10. `@astrojs/mdx` - 3 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (13 total, 2 thin omitted)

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
Cohesion: 0.11
Nodes (20): devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0, @playwright/test@^1.65.1, @types/node@^24.19.2, typescript@^6.0.3, yaml@^2.9.1, engines (+12 more)

### Community 4 - "vitest"
Cohesion: 0.47
Nodes (4): vitest@^5.1.1, vitest, enlace(), unirRuta()

### Community 5 - "esquemas.ts"
Cohesion: 0.18
Nodes (10): camposPieza, COMPONENTES, CONTEXTOS, ELABORADO_CON, ESTADOS, Ficha, Fuente, Leccion (+2 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "leer-contenido.ts"
Cohesion: 0.39
Nodes (5): idDe(), leerFrontmatter(), leerYaml(), listar(), Registro

### Community 10 - "integridad.test.ts"
Cohesion: 0.33
Nodes (5): esquemaFicha, fichas, fuentes, idsFuentes, lecciones

### Community 11 - "content.config.ts"
Cohesion: 0.40
Nodes (3): collections, fuentes, esquemaFuente

### Community 12 - "esquemas.test.ts"
Cohesion: 0.50
Nodes (3): esquemaLeccion, validarReglasPieza(), leccionMinima

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 49 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `astro` connect `dependencies` to `content.config.ts`, `package.json`, `esquemas.ts`?**
  _High betweenness centrality (0.162) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11067193675889328 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `integridad.test.ts`, `package.json`, `esquemas.test.ts`?**
  _High betweenness centrality (0.149) - this node is a cross-community bridge._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._