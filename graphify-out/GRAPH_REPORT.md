# Graph Report - CoNCursoDocente  (2026-11-24)

## Corpus Check
- 157 files · ~54,115 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 736 nodes · 1746 edges · 35 communities (32 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a67aa0a7`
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
- MiRuta.tsx
- package.json
- Cuestionario.tsx
- Repaso.tsx
- Cuestionario.tsx
- ComponentePractica
- progreso.ts
- ComponentePractica
- dominio.ts
- prueba-escrita.mdx
- AlmacenProgreso

## God Nodes (most connected - your core abstractions)
1. `Cuestionario()` - 35 edges
2. `ComponentePractica` - 35 edges
3. `vitest` - 27 edges
4. `enlace()` - 27 edges
5. `FlujoPrueba()` - 23 edges
6. `MiRuta()` - 20 edges
7. `@playwright/test` - 19 edges
8. `fechaColombia()` - 19 edges
9. `Prueba()` - 18 edges
10. `Practica()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `reiniciar()` --indirect_call--> `banco()`  [INFERRED]
  src/islands/Practica.tsx → tests/unit/cuestionario.test.ts
- `ResultadoComponente` --references--> `ComponentePractica`  [EXTRACTED]
  src/lib/prueba.ts → src/lib/esquemas.ts
- `ResultadoEje` --references--> `ComponentePractica`  [EXTRACTED]
  src/lib/prueba.ts → src/lib/esquemas.ts
- `con()` --calls--> `claveSesion()`  [EXTRACTED]
  tests/unit/sesion-prueba.test.ts → src/lib/sesion-prueba.ts
- `AlertaFormacion()` --calls--> `fechaColombia()`  [EXTRACTED]
  src/islands/AlertaFormacion.tsx → src/lib/fechas.ts

## Import Cycles
- None detected.

## Communities (35 total, 3 thin omitted)

### Community 0 - "antecedentes.ts"
Cohesion: 0.08
Nodes (40): almacenLocal(), alternar(), CalculadoraAntecedentes(), actualizar(), cambiarNumero(), CampoNumerico, CampoNumero(), CampoProps (+32 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "ComparadorEntidades.tsx"
Cohesion: 0.10
Nodes (27): ComparadorEntidades(), Criterio, Props, TEXTO_TIPO, Tipo, TIPOS, DatosOpec, Entidad (+19 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.07
Nodes (34): href, Props, Props, enlaces, Props, AREA_ACTIVA, Sitio, SITIO (+26 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.06
Nodes (52): vitest, casos, collections, fichas, fuentes, lecciones, preguntas, tarjetas (+44 more)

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
Cohesion: 0.24
Nodes (13): AlertaFormacion(), Props, CONDICIONES_FORMACION, NOTA_INTENSIDAD_FORMACION, TEXTO_FECHA_CORTE, TEXTO_REGLA_FORMACION, textoCierre(), aUTC() (+5 more)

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

### Community 24 - "MiRuta.tsx"
Cohesion: 0.24
Nodes (12): CONCURSO, enlaceDeAccion(), leerRangoAntecedentes(), MiRuta(), fechaColombia(), nombreComponente(), NOMBRES_AREA, NOMBRES_COMPONENTE (+4 more)

### Community 25 - "package.json"
Cohesion: 0.06
Nodes (41): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, preact@^11.2.0, ts-fsrs@6.0.0, devDependencies, @astrojs/check@^0.9.12 (+33 more)

### Community 26 - "Cuestionario.tsx"
Cohesion: 0.08
Nodes (56): empezar(), EnlaceAporte(), ProcedenciaPieza(), letraDe(), LETRAS_VISIBLES, ListaFuentes(), ListaJustificaciones(), Props (+48 more)

### Community 27 - "Repaso.tsx"
Cohesion: 0.14
Nodes (20): preact, NUEVAS_POR_DIA, borrar(), AvisoAlmacen(), Props, Repaso(), calificar(), textoPendientes() (+12 more)

### Community 28 - "Cuestionario.tsx"
Cohesion: 0.08
Nodes (51): Cuestionario(), otro(), responder(), siguiente(), ejesEfectivos(), MODOS, Ronda, seleccionDeDireccion() (+43 more)

### Community 29 - "ComponentePractica"
Cohesion: 0.06
Nodes (25): @axe-core/playwright@^4.14.0, @axe-core/playwright, @playwright/test, CUESTIONARIO, EjeReferencia, EJES_REFERENCIA, FORMATO_DIAGNOSTICO, FORMATO_PRUEBA (+17 more)

### Community 30 - "progreso.ts"
Cohesion: 0.11
Nodes (18): idb-keyval@6.3.0, idb-keyval, abrirProgreso(), CLAVES_PROGRESO, conTimeout(), esquemaEstadoTarjeta, esquemaIntento, esquemaRegistroTarjeta (+10 more)

### Community 31 - "ComponentePractica"
Cohesion: 0.18
Nodes (11): Props, Props, ConfigCuestionario, Dominio, ComponentePractica, Accion, EntradaPlan, conDiagnostico (+3 more)

### Community 32 - "dominio.ts"
Cohesion: 0.33
Nodes (9): DOMINIO, calcularDominio(), calcularDominioPorEje(), ReglasDominio, resumir(), ultimosPorPregunta(), Intento, cuatroBienMas (+1 more)

### Community 33 - "prueba-escrita.mdx"
Cohesion: 0.50
Nodes (3): Cómo usa este formato la plataforma, Lo que dice la convocatoria de 2026, Lo que mostró el concurso anterior (referencia)

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 305 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `esquemas.ts` to `antecedentes.ts`, `dominio.ts`, `ComparadorEntidades.tsx`, `Leccion.astro`, `fechas.ts`, `package.json`, `Cuestionario.tsx`, `Repaso.tsx`, `Cuestionario.tsx`, `ComponentePractica`, `progreso.ts`, `ComponentePractica`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `preact` connect `Repaso.tsx` to `antecedentes.ts`, `ComparadorEntidades.tsx`, `Leccion.astro`, `fechas.ts`, `MiRuta.tsx`, `package.json`, `Cuestionario.tsx`, `Cuestionario.tsx`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `ComparadorEntidades.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09759759759759759 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `ComponentePractica` to `package.json`, `ComparadorEntidades.tsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.06627175120325805 - nodes in this community are weakly interconnected._