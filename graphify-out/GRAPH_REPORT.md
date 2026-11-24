# Graph Report - CoNCursoDocente  (2026-11-24)

## Corpus Check
- 130 files · ~38,189 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 562 nodes · 1045 edges · 34 communities (32 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5cabae61`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- antecedentes.ts
- tsconfig.json
- ComparadorEntidades.tsx
- dependencies
- Leccion.astro
- esquemas.ts
- Concurso Docente Abierto
- La prueba de entrevista
- El programa de pedagogía
- LICENSE-CONTENIDO.md
- fechas.ts
- etapas.mdx
- elegir-opec.mdx
- inscripcion-simo.mdx
- requisitos-minimos.mdx
- antecedentes.mdx
- Contexto educativo
- Contexto educativo
- Contexto educativo
- norte-de-santander.mdx
- cali.mdx
- cartago.mdx
- tulua.mdx
- desplegar.yml
- @playwright/test
- devDependencies
- package.json
- scripts
- Practica.tsx
- @axe-core/playwright
- progreso.ts
- Procedencia.tsx
- preact
- prueba-escrita.mdx

## God Nodes (most connected - your core abstractions)
1. `vitest` - 21 edges
2. `Practica()` - 19 edges
3. `enlace()` - 19 edges
4. `ComponentePractica` - 16 edges
5. `@playwright/test` - 15 edges
6. `CalculadoraAntecedentes()` - 13 edges
7. `astro` - 11 edges
8. `formatearFecha()` - 10 edges
9. `Sitio` - 9 edges
10. `preact` - 8 edges

## Surprising Connections (you probably didn't know these)
- `cargarTarjetas()` --calls--> `enlace()`  [EXTRACTED]
  src/lib/banco.ts → src/lib/rutas.ts
- `Props` --references--> `DatosOpec`  [EXTRACTED]
  src/islands/ComparadorEntidades.tsx → src/lib/entidades.ts
- `ComparadorEntidades()` --calls--> `formatearFecha()`  [EXTRACTED]
  src/islands/ComparadorEntidades.tsx → src/lib/fechas.ts
- `ComparadorEntidades()` --calls--> `enlace()`  [EXTRACTED]
  src/islands/ComparadorEntidades.tsx → src/lib/rutas.ts
- `Props` --references--> `ComponentePractica`  [EXTRACTED]
  src/islands/Practica.tsx → src/lib/esquemas.ts

## Import Cycles
- None detected.

## Communities (34 total, 2 thin omitted)

### Community 0 - "antecedentes.ts"
Cohesion: 0.07
Nodes (44): almacenLocal(), alternar(), CalculadoraAntecedentes(), actualizar(), cambiarNumero(), CampoNumerico, CampoNumero(), CampoProps (+36 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "ComparadorEntidades.tsx"
Cohesion: 0.14
Nodes (19): ComparadorEntidades(), Criterio, Props, TEXTO_TIPO, Tipo, TIPOS, DatosOpec, Entidad (+11 more)

### Community 3 - "dependencies"
Cohesion: 0.22
Nodes (7): astro@^7.4.13, @astrojs/mdx@^8.1.6, @vite-pwa/astro@^2.0.4, astro, @astrojs/mdx, @astrojs/preact, @vite-pwa/astro

### Community 4 - "Leccion.astro"
Cohesion: 0.08
Nodes (23): href, Props, Props, enlaces, CONCURSO, AREA_ACTIVA, Sitio, Props (+15 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.05
Nodes (55): yaml@^2.9.1, vitest, yaml, FORMATO_DIAGNOSTICO, FORMATO_PRUEBA, FORMATO_SIMULACRO, FormatoPrueba, casos (+47 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "La prueba de entrevista"
Cohesion: 0.15
Nodes (12): Citación y qué pasa si no te presentas, Cuánto pesa, Cómo prepararte: sugerencias, Cómo se aplica, La audiencia pública de escogencia de vacante, La lista de elegibles, La prueba de entrevista, Nombramiento y período de prueba (+4 more)

### Community 8 - "El programa de pedagogía"
Cohesion: 0.17
Nodes (11): A quién se aplica, Cuándo termina el período de prueba, Cuánto dura, El programa de pedagogía, Puedes hacerlo antes del nombramiento, Quién puede ofrecerlo, Qué debe lograr, Qué debes acreditar al terminar el período de prueba (+3 more)

### Community 10 - "fechas.ts"
Cohesion: 0.26
Nodes (12): AlertaFormacion(), Props, textoCierre(), aUTC(), diasEntre(), EstadoCierre, estadoCierre(), fechaColombia() (+4 more)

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

### Community 15 - "antecedentes.mdx"
Cohesion: 0.22
Nodes (8): Experiencia: factor 6, Formación continua: factor 5, La docencia universitaria y el rango de la calculadora, La tabla para docentes de aula, Los títulos: factores 1, 2 y 3, Qué valora y a quién se aplica, Resultados y reclamaciones, Saber Pro y segunda lengua: factor 4

### Community 16 - "Contexto educativo"
Cohesion: 0.25
Nodes (7): Contexto educativo, Enlaces oficiales, Las ciudades que son entidades aparte, Los demás municipios que atiende, Los municipios del norte que atiende la secretaría departamental, Población rural, Territorio y escuela

### Community 17 - "Contexto educativo"
Cohesion: 0.29
Nodes (6): Contexto educativo, Enlaces oficiales, Las ciudades que son entidades aparte, Las regiones del departamento, Población rural, Territorio y escuela

### Community 18 - "Contexto educativo"
Cohesion: 0.29
Nodes (6): Contexto educativo, Enlaces oficiales, Las ciudades que son entidades aparte, Las provincias, Población rural, Territorio y escuela

### Community 19 - "norte-de-santander.mdx"
Cohesion: 0.33
Nodes (5): Contexto educativo, Enlaces oficiales, Población rural, Territorio y escuela, Un departamento de frontera

### Community 20 - "cali.mdx"
Cohesion: 0.50
Nodes (3): Contexto educativo, Enlaces oficiales, Territorio y escuela

### Community 21 - "cartago.mdx"
Cohesion: 0.50
Nodes (3): Contexto educativo, Enlaces oficiales, Territorio y escuela

### Community 22 - "tulua.mdx"
Cohesion: 0.50
Nodes (3): Contexto educativo, Enlaces oficiales, Territorio y escuela

### Community 23 - "desplegar.yml"
Cohesion: 0.06
Nodes (34): concurrency, cancel-in-progress, group, needs, runs-on, steps, environment, needs (+26 more)

### Community 25 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, @astrojs/check@^0.9.12, fake-indexeddb@^6.2.8, @playwright/test@^1.65.1, @types/node@^24.19.2, typescript@^6.0.3, @vite-pwa/assets-generator@^2.0.0, vitest@^5.1.1 (+5 more)

### Community 26 - "package.json"
Cohesion: 0.25
Nodes (7): engines, node, license, name, private, type, version

### Community 27 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check, dev, preview, test, test:e2e

### Community 28 - "Practica.tsx"
Cohesion: 0.07
Nodes (50): AvisoAlmacen(), LETRAS_VISIBLES, Practica(), elegir(), reiniciar(), responder(), siguiente(), Props (+42 more)

### Community 29 - "@axe-core/playwright"
Cohesion: 0.50
Nodes (3): @axe-core/playwright@^4.14.0, @axe-core/playwright, paginas

### Community 30 - "progreso.ts"
Cohesion: 0.08
Nodes (21): abrirProgreso(), AlmacenProgreso, CLAVES_PROGRESO, conTimeout(), esquemaEstadoTarjeta, esquemaIntento, esquemaRegistroTarjeta, EstadoGuardado (+13 more)

### Community 31 - "Procedencia.tsx"
Cohesion: 0.17
Nodes (13): Props, SITIO, EnlaceAporte(), ProcedenciaPieza(), PiezaAporte, urlAporte(), ProcedenciaPublica, ElaboradoCon (+5 more)

### Community 32 - "preact"
Cohesion: 0.25
Nodes (8): dependencies, @astrojs/preact@^6.1.6, idb-keyval@6.3.0, preact@^11.2.0, ts-fsrs@6.0.0, idb-keyval, preact, ts-fsrs

### Community 33 - "prueba-escrita.mdx"
Cohesion: 0.50
Nodes (3): Cómo usa este formato la plataforma, Lo que dice la convocatoria de 2026, Lo que mostró el concurso anterior (referencia)

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 262 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `esquemas.ts` to `antecedentes.ts`, `ComparadorEntidades.tsx`, `Leccion.astro`, `fechas.ts`, `devDependencies`, `package.json`, `Practica.tsx`, `progreso.ts`, `Procedencia.tsx`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Why does `preact` connect `preact` to `antecedentes.ts`, `ComparadorEntidades.tsx`, `fechas.ts`, `package.json`, `Practica.tsx`, `Procedencia.tsx`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `ComparadorEntidades.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14153846153846153 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `dependencies` to `antecedentes.ts`, `esquemas.ts`, `package.json`, `Practica.tsx`, `progreso.ts`, `Procedencia.tsx`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.08127721335268505 - nodes in this community are weakly interconnected._