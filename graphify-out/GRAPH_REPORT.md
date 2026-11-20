# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 64 files · ~10,304 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 231 nodes · 404 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1af806e3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- antecedentes.ts
- tsconfig.json
- ComparadorEntidades.tsx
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
1. `vitest` - 14 edges
2. `CalculadoraAntecedentes()` - 13 edges
3. `astro` - 8 edges
4. `@playwright/test` - 8 edges
5. `enlace()` - 8 edges
6. `scripts` - 7 edges
7. `ComparadorEntidades()` - 7 edges
8. `calcularAntecedentes()` - 7 edges
9. `formatearFecha()` - 6 edges
10. `preact` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Props` --references--> `DatosOpec`  [EXTRACTED]
  src/islands/ComparadorEntidades.tsx → src/lib/entidades.ts
- `ComparadorEntidades()` --calls--> `formatearFecha()`  [EXTRACTED]
  src/islands/ComparadorEntidades.tsx → src/lib/fechas.ts
- `ComparadorEntidades()` --calls--> `enlace()`  [EXTRACTED]
  src/islands/ComparadorEntidades.tsx → src/lib/rutas.ts
- `AlertaFormacion()` --calls--> `textoCierre()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/alerta.ts
- `AlertaFormacion()` --calls--> `estadoCierre()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/fechas.ts

## Import Cycles
- None detected.

## Communities (12 total, 2 thin omitted)

### Community 0 - "antecedentes.ts"
Cohesion: 0.08
Nodes (40): almacenLocal(), alternar(), CalculadoraAntecedentes(), actualizar(), cambiarNumero(), CampoNumerico, CampoNumero(), CampoProps (+32 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "ComparadorEntidades.tsx"
Cohesion: 0.15
Nodes (17): ComparadorEntidades(), Criterio, Props, TEXTO_TIPO, Tipo, TIPOS, DatosOpec, Entidad (+9 more)

### Community 3 - "package.json"
Cohesion: 0.06
Nodes (36): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0 (+28 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.10
Nodes (15): href, Props, Props, enlaces, CONCURSO, Sitio, SITIO, Props (+7 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.09
Nodes (23): astro, Props, collections, fuentes, lecciones, camposPieza, COMPONENTES, CONTEXTOS (+15 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "leer-contenido.ts"
Cohesion: 0.29
Nodes (7): idDe(), leerFrontmatter(), leerYaml(), listar(), Registro, datos, slugs

### Community 8 - "vitest"
Cohesion: 0.50
Nodes (3): vitest, PiezaAporte, urlAporte()

### Community 10 - "fechas.ts"
Cohesion: 0.26
Nodes (12): AlertaFormacion(), Props, TEXTO_REGLA_FORMACION, textoCierre(), aUTC(), diasEntre(), EstadoCierre, estadoCierre() (+4 more)

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 98 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `antecedentes.ts`, `ComparadorEntidades.tsx`, `package.json`, `Leccion.astro`, `esquemas.ts`, `leer-contenido.ts`, `fechas.ts`?**
  _High betweenness centrality (0.231) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `preact` connect `package.json` to `antecedentes.ts`, `fechas.ts`, `ComparadorEntidades.tsx`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Should `ComparadorEntidades.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14855072463768115 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `esquemas.ts` to `antecedentes.ts`, `package.json`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.056025369978858354 - nodes in this community are weakly interconnected._