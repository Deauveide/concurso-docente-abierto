# Graph Report - CoNCursoDocente  (2026-11-20)

## Corpus Check
- 68 files · ~14,757 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 265 nodes · 438 edges · 15 communities (14 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `22647a4d`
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
- scripts
- LICENSE-CONTENIDO.md
- fechas.ts
- etapas.mdx
- elegir-opec.mdx
- inscripcion-simo.mdx
- requisitos-minimos.mdx

## God Nodes (most connected - your core abstractions)
1. `vitest` - 14 edges
2. `CalculadoraAntecedentes()` - 13 edges
3. `astro` - 8 edges
4. `@playwright/test` - 8 edges
5. `ComparadorEntidades()` - 8 edges
6. `enlace()` - 8 edges
7. `scripts` - 7 edges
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

## Communities (15 total, 1 thin omitted)

### Community 0 - "antecedentes.ts"
Cohesion: 0.08
Nodes (40): almacenLocal(), alternar(), CalculadoraAntecedentes(), actualizar(), cambiarNumero(), CampoNumerico, CampoNumero(), CampoProps (+32 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "ComparadorEntidades.tsx"
Cohesion: 0.15
Nodes (18): ComparadorEntidades(), Criterio, Props, TEXTO_TIPO, Tipo, TIPOS, DatosOpec, Entidad (+10 more)

### Community 3 - "package.json"
Cohesion: 0.07
Nodes (28): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, devDependencies, @astrojs/check@^0.9.12, @axe-core/playwright@^4.14.0 (+20 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.09
Nodes (17): href, Props, Props, enlaces, CONCURSO, Sitio, SITIO, Props (+9 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.09
Nodes (24): vitest@^5.1.1, astro, vitest, Props, collections, fuentes, lecciones, camposPieza (+16 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "leer-contenido.ts"
Cohesion: 0.26
Nodes (8): TIPOS_ETC, idDe(), leerFrontmatter(), leerYaml(), listar(), Registro, datos, slugs

### Community 8 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check, dev, preview, test, test:e2e

### Community 10 - "fechas.ts"
Cohesion: 0.26
Nodes (12): AlertaFormacion(), Props, TEXTO_REGLA_FORMACION, textoCierre(), aUTC(), diasEntre(), EstadoCierre, estadoCierre() (+4 more)

### Community 11 - "etapas.mdx"
Cohesion: 0.25
Nodes (7): Cuánto pesa cada prueba, Las doce etapas, Prueba de Aptitudes y Competencias Básicas, Prueba Psicotécnica, Quién sigue después de la prueba eliminatoria, Qué evalúan las pruebas escritas, Qué normas rigen el concurso

### Community 12 - "elegir-opec.mdx"
Cohesion: 0.20
Nodes (9): Cercanía y costos, Contexto, Criterios para decidir, Elegir un territorio para enseñar, Las vacantes de la reserva que quedan desiertas, Lo que no da puntos, Qué eliges al inscribirte, Ruralidad (+1 more)

### Community 13 - "inscripcion-simo.mdx"
Cohesion: 0.22
Nodes (8): Derechos de participación, Dónde y en qué orden, Fecha de corte: requisitos causados, Fechas, La constancia de inscripción, Los documentos, Paso a paso en SIMO, Una sola OPEC

### Community 14 - "requisitos-minimos.mdx"
Cohesion: 0.22
Nodes (8): Cuándo ocurre la VRM, Cómo se acredita el título, De dónde salen los requisitos, Documentos que se cargan, Ejemplo: Docente de Humanidades y Lengua Castellana, Qué debe decir una certificación laboral, Títulos que habilitan, Títulos que no están en la lista

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 125 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `esquemas.ts` to `antecedentes.ts`, `ComparadorEntidades.tsx`, `package.json`, `Leccion.astro`, `leer-contenido.ts`, `fechas.ts`?**
  _High betweenness centrality (0.176) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `preact` connect `package.json` to `antecedentes.ts`, `fechas.ts`, `ComparadorEntidades.tsx`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `esquemas.ts` to `antecedentes.ts`, `package.json`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.09009009009009009 - nodes in this community are weakly interconnected._