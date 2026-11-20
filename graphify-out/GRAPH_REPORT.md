# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 53 files · ~5,744 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 185 nodes · 295 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `94c71622`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- antecedentes.ts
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
1. `vitest` - 12 edges
2. `astro` - 8 edges
3. `scripts` - 7 edges
4. `calcularAntecedentes()` - 7 edges
5. `@playwright/test` - 6 edges
6. `Sitio` - 5 edges
7. `estadoCierre()` - 5 edges
8. `enlace()` - 5 edges
9. `listar()` - 5 edges
10. `AlertaFormacion()` - 4 edges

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

### Community 0 - "antecedentes.ts"
Cohesion: 0.12
Nodes (23): anios(), calcularAntecedentes(), DesgloseFactor, NivelEducacion, NivelOtraArea, PerfilAntecedentes, rangoAntecedentes(), redondeo2() (+15 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check, dev, preview, test, test:e2e

### Community 3 - "package.json"
Cohesion: 0.07
Nodes (29): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0 (+21 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.13
Nodes (10): enlaces, CONCURSO, Sitio, SITIO, Props, enlace(), unirRuta(), ponderacion (+2 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.11
Nodes (20): Props, Props, collections, fuentes, lecciones, Props, camposPieza, COMPONENTES (+12 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "leer-contenido.ts"
Cohesion: 0.21
Nodes (10): esquemaFicha, fichas, fuentes, idsFuentes, lecciones, idDe(), leerFrontmatter(), leerYaml() (+2 more)

### Community 8 - "vitest"
Cohesion: 0.21
Nodes (8): vitest@^5.1.1, vitest, href, Props, PiezaAporte, urlAporte(), formatearNumero(), leerNumero()

### Community 10 - "fechas.ts"
Cohesion: 0.26
Nodes (12): AlertaFormacion(), Props, TEXTO_REGLA_FORMACION, textoCierre(), aUTC(), diasEntre(), EstadoCierre, estadoCierre() (+4 more)

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 80 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `antecedentes.ts`, `package.json`, `Leccion.astro`, `esquemas.ts`, `leer-contenido.ts`, `fechas.ts`?**
  _High betweenness centrality (0.303) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12433862433862433 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `package.json` to `antecedentes.ts`, `esquemas.ts`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07207207207207207 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.12681159420289856 - nodes in this community are weakly interconnected._