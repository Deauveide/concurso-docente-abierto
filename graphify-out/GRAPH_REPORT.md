# Graph Report - CoNCursoDocente  (2026-11-24)

## Corpus Check
- 193 files · ~61,865 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .css 1)

## Summary
- 1138 nodes · 2126 edges · 72 communities (68 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `96429587`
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
- MiRuta.tsx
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
- Practica.tsx
- package.json
- Cuestionario
- Prueba.tsx
- Cuestionario.tsx
- ComponentePractica
- progreso.ts
- aviso-1-inscripcion-previa.yaml
- aviso-2-interpretacion-en-lengua-de-senas.yaml
- prueba-escrita.mdx
- aviso-3-la-nota-al-pie.yaml
- aviso-4-acceso-al-taller.yaml
- cosecha-1-lo-que-hacen-hoy.yaml
- cosecha-2-tesis.yaml
- cosecha-3-funcion-de-la-objecion.yaml
- cosecha-4-vacio-del-argumento.yaml
- guajira-1-quien-decide.yaml
- guajira-2-organizacion-del-texto.yaml
- guajira-3-respuesta-a-una-objecion.yaml
- rio-1-la-tarea-de-la-grabadora.yaml
- rio-2-la-linea-sin-letrero.yaml
- rio-3-el-silencio-de-la-abuela.yaml
- rio-4-el-gesto-del-padre.yaml
- rio-5-la-memoria-del-lugar.yaml
- sesion-prueba.ts
- entrenamiento.ts
- opec.test.ts
- vitest
- banco.ts
- @playwright/test
- integridad.test.ts
- aviso-semana-de-la-lectura-accesible.yaml
- columna-la-cosecha-tambien-ensena.yaml
- cuento-los-nombres-del-rio.yaml
- leer-en-dos-lenguas-en-la-guajira.yaml
- leer-contenido.ts
- argumento.yaml
- inferencia.yaml
- intencion-comunicativa.yaml
- secuencia-explicativa.yaml
- tesis.yaml
- textos-continuos-y-discontinuos.yaml
- tipologia-textual.yaml
- tres-afirmaciones.yaml
- cuestionario.spec.ts
- @axe-core/playwright
- que-evalua.mdx
- [componente].json.ts

## God Nodes (most connected - your core abstractions)
1. `ComponentePractica` - 36 edges
2. `Cuestionario()` - 35 edges
3. `enlace()` - 28 edges
4. `vitest` - 27 edges
5. `FlujoPrueba()` - 23 edges
6. `@playwright/test` - 21 edges
7. `MiRuta()` - 20 edges
8. `fechaColombia()` - 19 edges
9. `Prueba()` - 18 edges
10. `Practica()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `reiniciar()` --indirect_call--> `banco()`  [INFERRED]
  src/islands/Practica.tsx → tests/unit/cuestionario.test.ts
- `Props` --references--> `ComponentePractica`  [EXTRACTED]
  src/islands/Practica.tsx → src/lib/esquemas.ts
- `ConfigCuestionario` --references--> `ComponentePractica`  [EXTRACTED]
  src/lib/cuestionario.ts → src/lib/esquemas.ts
- `Accion` --references--> `ComponentePractica`  [EXTRACTED]
  src/lib/plan.ts → src/lib/esquemas.ts
- `ResultadoComponente` --references--> `ComponentePractica`  [EXTRACTED]
  src/lib/prueba.ts → src/lib/esquemas.ts

## Import Cycles
- None detected.

## Communities (72 total, 4 thin omitted)

### Community 0 - "antecedentes.ts"
Cohesion: 0.08
Nodes (38): almacenLocal(), alternar(), CalculadoraAntecedentes(), actualizar(), cambiarNumero(), CampoNumerico, CampoNumero(), CampoProps (+30 more)

### Community 1 - "tsconfig.json"
Cohesion: 0.25
Nodes (7): astro/tsconfigs/strict, compilerOptions, jsx, jsxImportSource, exclude, extends, include

### Community 2 - "ComparadorEntidades.tsx"
Cohesion: 0.19
Nodes (15): ComparadorEntidades(), Criterio, TEXTO_TIPO, Tipo, TIPOS, Entidad, filtrarEntidades(), FiltroEntidades (+7 more)

### Community 4 - "Leccion.astro"
Cohesion: 0.07
Nodes (36): href, Props, Props, enlaces, Props, Sitio, SITIO, Props (+28 more)

### Community 5 - "esquemas.ts"
Cohesion: 0.11
Nodes (24): casos, collections, fichas, fuentes, lecciones, preguntas, tarjetas, camposPieza (+16 more)

### Community 6 - "Concurso Docente Abierto"
Cohesion: 0.40
Nodes (4): Concurso Docente Abierto, Cómo aportar, Cómo correr el proyecto, Licencias

### Community 7 - "La prueba de entrevista"
Cohesion: 0.15
Nodes (12): Citación y qué pasa si no te presentas, Cuánto pesa, Cómo prepararte: sugerencias, Cómo se aplica, La audiencia pública de escogencia de vacante, La lista de elegibles, La prueba de entrevista, Nombramiento y período de prueba (+4 more)

### Community 8 - "El programa de pedagogía"
Cohesion: 0.17
Nodes (11): A quién se aplica, Cuándo termina el período de prueba, Cuánto dura, El programa de pedagogía, Puedes hacerlo antes del nombramiento, Quién puede ofrecerlo, Qué debe lograr, Qué debes acreditar al terminar el período de prueba (+3 more)

### Community 10 - "MiRuta.tsx"
Cohesion: 0.06
Nodes (46): CONCURSO, AREA_ACTIVA, DOMINIO, AlertaFormacion(), Props, Carga, enlaceDeAccion(), leerRangoAntecedentes() (+38 more)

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

### Community 24 - "Practica.tsx"
Cohesion: 0.18
Nodes (16): preact, responder(), siguiente(), AvisoAlmacen(), Practica(), elegir(), responder(), siguiente() (+8 more)

### Community 25 - "package.json"
Cohesion: 0.06
Nodes (41): dependencies, astro@^7.4.13, @astrojs/mdx@^8.1.6, @astrojs/preact@^6.1.6, idb-keyval@6.3.0, preact@^11.2.0, ts-fsrs@6.0.0, devDependencies (+33 more)

### Community 26 - "Cuestionario"
Cohesion: 0.15
Nodes (24): Cuestionario(), empezar(), otro(), ejesEfectivos(), seleccionDeDireccion(), textoDisponibles(), almacenLocal(), FlujoPrueba() (+16 more)

### Community 27 - "Prueba.tsx"
Cohesion: 0.25
Nodes (17): EnlaceAporte(), ProcedenciaPieza(), letraDe(), LETRAS_VISIBLES, ListaFuentes(), ListaJustificaciones(), Props, TextoCaso() (+9 more)

### Community 28 - "Cuestionario.tsx"
Cohesion: 0.11
Nodes (30): MODOS, Ronda, SeleccionEjes, reiniciar(), barajar(), crearAzar(), hashTexto(), ordenOpciones() (+22 more)

### Community 29 - "ComponentePractica"
Cohesion: 0.20
Nodes (12): Props, BancoComponente, TarjetaPublica, ComponentePractica, TEXTO_SIN_PERSISTENCIA, usarBancoDePrueba(), BANCO_PRUEBA, bancoPara() (+4 more)

### Community 30 - "progreso.ts"
Cohesion: 0.08
Nodes (33): NUEVAS_POR_DIA, Props, Repaso(), calificar(), textoPendientes(), cargarTarjetas(), parrafos(), abrirProgreso() (+25 more)

### Community 31 - "aviso-1-inscripcion-previa.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 32 - "aviso-2-interpretacion-en-lengua-de-senas.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 33 - "prueba-escrita.mdx"
Cohesion: 0.50
Nodes (3): Cómo usa este formato la plataforma, Lo que dice la convocatoria de 2026, Lo que mostró el concurso anterior (referencia)

### Community 34 - "aviso-3-la-nota-al-pie.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 35 - "aviso-4-acceso-al-taller.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 36 - "cosecha-1-lo-que-hacen-hoy.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 37 - "cosecha-2-tesis.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 38 - "cosecha-3-funcion-de-la-objecion.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 39 - "cosecha-4-vacio-del-argumento.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 40 - "guajira-1-quien-decide.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 41 - "guajira-2-organizacion-del-texto.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 42 - "guajira-3-respuesta-a-una-objecion.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 43 - "rio-1-la-tarea-de-la-grabadora.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 44 - "rio-2-la-linea-sin-letrero.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 45 - "rio-3-el-silencio-de-la-abuela.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 46 - "rio-4-el-gesto-del-padre.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 47 - "rio-5-la-memoria-del-lugar.yaml"
Cohesion: 0.12
Nodes (16): caso, clave, componente, contextos, dificultad, ejes, elaborado_con, enunciado (+8 more)

### Community 48 - "sesion-prueba.ts"
Cohesion: 0.21
Nodes (15): borrar(), Props, PropsFlujo, ModoPrueba, borrarSesion(), borrarSesiones(), cargarSesion(), claveSesion() (+7 more)

### Community 49 - "entrenamiento.ts"
Cohesion: 0.21
Nodes (9): CUESTIONARIO, EjeReferencia, EJES_REFERENCIA, FORMATO_DIAGNOSTICO, FORMATO_PRUEBA, FORMATO_SIMULACRO, FormatoPrueba, MINUTOS_POR_PREGUNTA (+1 more)

### Community 50 - "opec.test.ts"
Cohesion: 0.15
Nodes (9): Props, DatosOpec, TIPOS_ETC, datos, slugsConFicha, datos, slugs, datos (+1 more)

### Community 51 - "vitest"
Cohesion: 0.21
Nodes (12): vitest, truncar2(), AjusteTiempo, calificarPorEje(), calificarPrueba(), dosCifras(), formatearReloj(), ResultadoComponente (+4 more)

### Community 52 - "banco.ts"
Cohesion: 0.26
Nodes (11): construirTarjetas(), EntradasBanco, FuentePublica, ProcedenciaPublica, Caso, ElaboradoCon, Estado, Pregunta (+3 more)

### Community 54 - "integridad.test.ts"
Cohesion: 0.15
Nodes (11): casos, casosMap, fichas, fuentes, idsFuentes, lecciones, opec, PiezaSemilla (+3 more)

### Community 55 - "aviso-semana-de-la-lectura-accesible.yaml"
Cohesion: 0.18
Nodes (10): atribucion, componente, contextos, ejes, elaborado_con, estado, fuentes, texto (+2 more)

### Community 56 - "columna-la-cosecha-tambien-ensena.yaml"
Cohesion: 0.18
Nodes (10): atribucion, componente, contextos, ejes, elaborado_con, estado, fuentes, texto (+2 more)

### Community 57 - "cuento-los-nombres-del-rio.yaml"
Cohesion: 0.18
Nodes (10): atribucion, componente, contextos, ejes, elaborado_con, estado, fuentes, texto (+2 more)

### Community 58 - "leer-en-dos-lenguas-en-la-guajira.yaml"
Cohesion: 0.18
Nodes (10): atribucion, componente, contextos, ejes, elaborado_con, estado, fuentes, texto (+2 more)

### Community 59 - "leer-contenido.ts"
Cohesion: 0.33
Nodes (7): yaml@^2.9.1, yaml, idDe(), leerFrontmatter(), leerYaml(), listar(), Registro

### Community 60 - "argumento.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 61 - "inferencia.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 62 - "intencion-comunicativa.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 63 - "secuencia-explicativa.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 64 - "tesis.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 65 - "textos-continuos-y-discontinuos.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 66 - "tipologia-textual.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 67 - "tres-afirmaciones.yaml"
Cohesion: 0.22
Nodes (8): anverso, componente, ejes, elaborado_con, estado, fuentes, reverso, verificado_en

### Community 68 - "cuestionario.spec.ts"
Cohesion: 0.29
Nodes (3): grupoComponente(), NOMBRES, soloComponente()

### Community 69 - "@axe-core/playwright"
Cohesion: 0.29
Nodes (3): @axe-core/playwright@^4.14.0, @axe-core/playwright, paginas

### Community 70 - "que-evalua.mdx"
Cohesion: 0.33
Nodes (5): Cómo prepararse, Cómo se pregunta, Docencia responsable, Para practicar, Qué evalúa

## Knowledge Gaps
- **1 isolated node(s):** `astro/tsconfigs/strict`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 660 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `antecedentes.ts`, `ComparadorEntidades.tsx`, `Leccion.astro`, `esquemas.ts`, `MiRuta.tsx`, `sesion-prueba.ts`, `entrenamiento.ts`, `opec.test.ts`, `banco.ts`, `integridad.test.ts`, `Practica.tsx`, `package.json`, `Cuestionario.tsx`, `progreso.ts`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **What connects `astro/tsconfigs/strict` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `antecedentes.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08309178743961353 - nodes in this community are weakly interconnected._
- **Why does `preact` connect `Practica.tsx` to `antecedentes.ts`, `ComparadorEntidades.tsx`, `Leccion.astro`, `MiRuta.tsx`, `package.json`, `Prueba.tsx`, `Cuestionario.tsx`, `progreso.ts`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `Leccion.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.06522522522522523 - nodes in this community are weakly interconnected._
- **Why does `Cuestionario()` connect `Cuestionario` to `Leccion.astro`, `MiRuta.tsx`, `sesion-prueba.ts`, `vitest`, `Practica.tsx`, `Prueba.tsx`, `Cuestionario.tsx`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `esquemas.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._