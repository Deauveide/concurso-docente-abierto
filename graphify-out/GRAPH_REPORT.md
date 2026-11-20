# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 56 files · ~6,981 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 203 nodes · 343 edges · 11 communities (9 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ca5d91b8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- antecedentes.ts
- tsconfig.json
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
1. `CalculadoraAntecedentes()` - 13 edges
2. `vitest` - 12 edges
3. `astro` - 8 edges
4. `scripts` - 7 edges
5. `@playwright/test` - 7 edges
6. `calcularAntecedentes()` - 7 edges
7. `enlace()` - 6 edges
8. `Sitio` - 5 edges
9. `PerfilAntecedentes` - 5 edges
10. `rangoAntecedentes()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `AlertaFormacion()` --calls--> `textoCierre()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/alerta.ts
- `AlertaFormacion()` --calls--> `estadoCierre()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/fechas.ts
- `AlertaFormacion()` --calls--> `fechaColombia()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/fechas.ts
- `textosDesde()` --calls--> `formatearNumero()`  [EXTRACTED]
  src/islands/CalculadoraAntecedentes.tsx → src/lib/numeros.ts
- `CalculadoraAntecedentes()` --calls--> `rangoAntecedentes()`  [EXTRACTED]
  src/islands/CalculadoraAntecedentes.tsx → src/lib/antecedentes.ts

## Import Cycles
- None detected.

## Communities (11 total, 2 thin omitted)

### Community 0 - "antecedentes.ts"
Cohesion: 0.08
Nodes (40): almacenLocal(), alternar(), CalculadoraAntecedentes(), actualizar(), cambiarNumero(), CampoNumerico, CampoNumero(), CampoProps (+32 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 3 - "package.json"
Cohesion: 0.06
Nodes (37): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0 (+29 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.10
Nodes (15): href, Props, Props, enlaces, CONCURSO, Sitio, SITIO, Props (+7 more)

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
Cohesion: 0.50
Nodes (3): vitest, PiezaAporte, urlAporte()

### Community 10 - "fechas.ts"
Cohesion: 0.26
Nodes (12): AlertaFormacion(), Props, TEXTO_REGLA_FORMACION, textoCierre(), aUTC(), diasEntre(), EstadoCierre, estadoCierre() (+4 more)

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 86 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `antecedentes.ts`, `package.json`, `Leccion.astro`, `esquemas.ts`, `fechas.ts`?**
  _High betweenness centrality (0.225) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `package.json` to `antecedentes.ts`, `esquemas.ts`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05507246376811594 - nodes in this community are weakly interconnected._
- **Why does `preact` connect `package.json` to `antecedentes.ts`, `fechas.ts`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.10227272727272728 - nodes in this community are weakly interconnected._