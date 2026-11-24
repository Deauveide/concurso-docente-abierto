# Graph Report - CoNCursoDocente  (2026-11-24)

## Corpus Check
- 144 files · ~44,849 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 645 nodes · 1360 edges · 36 communities (33 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7c70474c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- antecedentes.ts
- tsconfig.json
- ComparadorEntidades.tsx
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
- astro
- Prueba.tsx
- devDependencies
- Practica.tsx
- entrenamiento.ts
- progreso.ts
- Procedencia.tsx
- package.json
- prueba-escrita.mdx
- @axe-core/playwright
- scripts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 24 edges
2. `enlace()` - 23 edges
3. `FlujoPrueba()` - 21 edges
4. `ComponentePractica` - 19 edges
5. `Prueba()` - 18 edges
6. `@playwright/test` - 17 edges
7. `Practica()` - 17 edges
8. `CalculadoraAntecedentes()` - 13 edges
9. `Repaso()` - 13 edges
10. `fechaColombia()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `con()` --calls--> `claveSesion()`  [EXTRACTED]
  tests/unit/sesion-prueba.test.ts → src/lib/sesion-prueba.ts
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

## Communities (36 total, 3 thin omitted)

### Community 0 - "antecedentes.ts"
Cohesion: 0.08
Nodes (40): almacenLocal(), alternar(), CalculadoraAntecedentes(), actualizar(), cambiarNumero(), CampoNumerico, CampoNumero(), CampoProps (+32 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "ComparadorEntidades.tsx"
Cohesion: 0.12
Nodes (21): ComparadorEntidades(), Criterio, Props, TEXTO_TIPO, Tipo, TIPOS, DatosOpec, Entidad (+13 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.09
Nodes (23): href, Props, Props, enlaces, CONCURSO, AREA_ACTIVA, Sitio, Props (+15 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.06
Nodes (49): vitest, casos, collections, fichas, fuentes, lecciones, preguntas, tarjetas (+41 more)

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
Cohesion: 0.23
Nodes (14): AlertaFormacion(), Props, CONDICIONES_FORMACION, NOTA_INTENSIDAD_FORMACION, TEXTO_FECHA_CORTE, TEXTO_REGLA_FORMACION, textoCierre(), aUTC() (+6 more)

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

### Community 25 - "astro"
Cohesion: 0.16
Nodes (12): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, ts-fsrs@6.0.0, @vite-pwa/astro@^2.0.4, astro (+4 more)

### Community 26 - "Prueba.tsx"
Cohesion: 0.09
Nodes (50): EnlaceAporte(), ProcedenciaPieza(), letraDe(), LETRAS_VISIBLES, ListaFuentes(), ListaJustificaciones(), Props, TextoCaso() (+42 more)

### Community 27 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, @astrojs/check@^0.9.12, fake-indexeddb@^6.2.8, @playwright/test@^1.65.1, @types/node@^24.19.2, typescript@^6.0.3, vitest@^5.1.1, yaml@^2.9.1 (+5 more)

### Community 28 - "Practica.tsx"
Cohesion: 0.08
Nodes (46): Practica(), elegir(), reiniciar(), responder(), siguiente(), Props, otra(), barajar() (+38 more)

### Community 29 - "entrenamiento.ts"
Cohesion: 0.24
Nodes (5): FORMATO_DIAGNOSTICO, FORMATO_PRUEBA, FORMATO_SIMULACRO, FormatoPrueba, NUEVAS_POR_DIA

### Community 30 - "progreso.ts"
Cohesion: 0.06
Nodes (39): idb-keyval@6.3.0, idb-keyval, preact, AvisoAlmacen(), Props, Repaso(), calificar(), textoPendientes() (+31 more)

### Community 31 - "Procedencia.tsx"
Cohesion: 0.19
Nodes (11): Props, SITIO, PiezaAporte, urlAporte(), ProcedenciaPublica, ElaboradoCon, Estado, Leccion (+3 more)

### Community 32 - "package.json"
Cohesion: 0.20
Nodes (9): @vite-pwa/assets-generator@^2.0.0, engines, node, license, name, private, type, version (+1 more)

### Community 33 - "prueba-escrita.mdx"
Cohesion: 0.50
Nodes (3): Cómo usa este formato la plataforma, Lo que dice la convocatoria de 2026, Lo que mostró el concurso anterior (referencia)

### Community 34 - "@axe-core/playwright"
Cohesion: 0.29
Nodes (3): @axe-core/playwright@^4.14.0, @axe-core/playwright, paginas

### Community 35 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, check, dev, preview, test, test:e2e

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 277 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `esquemas.ts` to `package.json`, `antecedentes.ts`, `ComparadorEntidades.tsx`, `Leccion.astro`, `fechas.ts`, `Prueba.tsx`, `devDependencies`, `Practica.tsx`, `entrenamiento.ts`, `progreso.ts`, `Procedencia.tsx`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `preact` connect `progreso.ts` to `package.json`, `antecedentes.ts`, `ComparadorEntidades.tsx`, `fechas.ts`, `astro`, `Prueba.tsx`, `Practica.tsx`, `Procedencia.tsx`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `ComparadorEntidades.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11954022988505747 - nodes in this community are weakly interconnected._
- **Why does `astro` connect `astro` to `package.json`, `antecedentes.ts`, `esquemas.ts`, `Prueba.tsx`, `Practica.tsx`, `progreso.ts`, `Procedencia.tsx`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.08735150244584207 - nodes in this community are weakly interconnected._