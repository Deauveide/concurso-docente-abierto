# Paquetes de concurso

El motor (`src/`) no sabe de ningún concurso. Cada concurso es un paquete en `concursos/<id>/`, y se elige al compilar con la variable `CONCURSO`:

```bash
CONCURSO=<id> npm run build                 # compila el paquete en dist/
node scripts/verificar-paquete.mjs <id>     # lo compila en dist-<id>/ y revisa que el sitio sea solo suyo
npm run verificar:paquetes                  # lo mismo para prueba, docente-2026 y car-2026
```

Sin `CONCURSO` se compila `docente-2026`. Si el id no es válido o su `paquete.json` no existe, el build falla: nunca cae en silencio al docente.

Este archivo es el contrato completo de un paquete. `concursos/prueba/` es el ejemplo mínimo: un paquete inventado con dos componentes que cumple todo lo que sigue.

## Los paquetes

| Paquete | Qué es | Entrenamiento |
|---|---|---|
| `docente-2026` | el concurso de méritos docente de la CNSC (Procesos de Selección 2917 a 3006 de 2026); el que se compila por defecto | sí |
| `car-2026` | el proceso de selección de las 33 Corporaciones Autónomas Regionales (Procesos de Selección 2884 a 2916 de 2026) | sí |
| `prueba` | el ejemplo mínimo e inventado que comprueba que el motor compila cualquier concurso | sí |

## La carpeta

```text
concursos/<id>/
  paquete.json              obligatorio: el sitio, sus capacidades, sus páginas y su menú
  paquete.ts                obligatorio: el PAQUETE (componentes, áreas, contextos, almacén, prueba)
  entrenamiento.ts          con entrenamiento: el formato de la prueba y los parámetros del entrenamiento
  contrato.check.ts         obligatorio: hace que `astro check` revise el paquete contra el contrato
  islas/SeccionTramites.tsx obligatorio: la sección de trámites de Mi ruta (o null)
  paginas/                  las páginas propias del paquete, en .astro
  contenido/                el contenido versionado: fuentes, lecciones, fichas, preguntas, casos, tarjetas
  pruebas/                  opcional: pruebas de Vitest propias del paquete (*.test.ts)
  lib/, datos/              opcional: código y datos propios del paquete
```

El `id` es el nombre de la carpeta: solo minúsculas, números y guiones.

## `paquete.json`

Es lo único que lee `astro.config.mjs`, antes de que exista Vite. Lo valida `src/motor/esquema-paquete.mjs` al compilar: si no cumple, el build falla con la ruta del archivo y el camino de cada campo.

| Campo | Regla |
|---|---|
| `sitio.id` | igual al nombre de la carpeta; minúsculas, números y guiones |
| `sitio.nombre` | el nombre del sitio: título, manifiesto y portada |
| `sitio.nombreCorto` | el nombre corto del manifiesto |
| `sitio.descripcion` | la descripción por defecto de las páginas |
| `sitio.concursoCorto` | el concurso en pocas palabras ("concurso de prueba") |
| `sitio.concursoLargo` | el concurso con su nombre completo |
| `sitio.revisor` | quién hace la revisión final de una pieza (estado `revisado-por-docente`) |
| `sitio.idioma` | siempre `"es-CO"` |
| `sitio.repo` | `{ owner, nombre }` del repositorio, para los enlaces de aporte |
| `sitio.urlBase` | la URL pública completa; debe terminar en `sitio.base` |
| `sitio.base` | la ruta del sitio, como `"/mi-sitio"`: con `/` al inicio y sin `/` final |
| `sitio.colorTema` | un color `#rrggbb` para el manifiesto |
| `capacidades.entrenamiento` | `true` agrega las páginas `/entrenar/` y `/aprende/` del motor; `false` no las agrega |
| `paginas` | `[{ patron, archivo }]`: cada página propia, con `patron` desde `/` y `archivo` relativo a la carpeta del paquete |
| `navegacion` | `[{ texto, ruta }]`: el menú, con `ruta` desde `/`; sin entrenamiento no puede apuntar a `/entrenar/` ni a `/aprende/` |

## `paquete.ts`

Exporta `PAQUETE = definirPaquete({ … })` (`@motor/motor/paquete`), que cumple la interfaz `Paquete`:

- `json`: el `paquete.json`, importado con `with { type: 'json' }` y convertido a `PaqueteJson`.
- `componentes`: `[{ id, nombre, porArea? }]`, los componentes de práctica. Las piezas de un componente con `porArea: true` declaran un área de `areas` y van en `<componente>/<area>/`; su banco y sus nombres van por área. Con entrenamiento, la lista no puede estar vacía; sin él, debe estarlo.
- `otrosComponentes`: los componentes que no se practican con preguntas (por ejemplo `'tramite'`). Solo si incluye `'tramite'`, la descripción de Mi ruta (`/entrenar/`) nombra los trámites del concurso.
- `areas`: `{ id: nombre }` de las áreas; `areaActiva`: el área que se entrena, o `null` si no hay áreas.
- `contextos`: `[{ id, nombre }]`, los contextos territoriales que puede declarar una pieza.
- `almacen`: `{ progreso, prefijoClaves }`, ver más abajo.
- `prueba`: `{ pesoEscrita, examenEstimadoInicio, minimoAprobatorio }`, o `null` en lo que el concurso no ha publicado.

## `entrenamiento.ts`

Con entrenamiento, exporta cada campo de `EntrenamientoPaquete<C>` (`@motor/motor/entrenamiento`), con `C` las ids de sus componentes: `AREA_ACTIVA`, `FORMATO_PRUEBA`, `FORMATO_SIMULACRO`, `FORMATO_DIAGNOSTICO`, `NUEVAS_POR_DIA`, `EJES_REFERENCIA`, `UMBRAL_REPASO_EJE`, `MINUTOS_POR_PREGUNTA`, `PRACTICA`, `CUESTIONARIO` y `DOMINIO`. Un formato o unos ejes que ninguna fuente primaria confirma llevan `oficial: false` y una etiqueta que lo dice.

**Advertencia.** El `entrenamiento.ts` de un paquete no importa tipos del motor que dependan de `@concurso`, como `ComponentePractica` de `@motor/lib/esquemas`: en `tsconfig` y en Vitest `@concurso` apunta siempre al docente, así que esos tipos serían los del docente y el paquete se revisaría contra otro concurso. Las ids salen del propio paquete:

```ts
import type { EntrenamientoPaquete } from '@motor/motor/entrenamiento';
import { PAQUETE } from './paquete';

type Componente = (typeof PAQUETE.componentes)[number]['id'];
type Entrenamiento = EntrenamientoPaquete<Componente>;
```

`src/motor/entrenamiento.ts` no importa `@concurso`, así que sus tipos sí se pueden usar.

## `contrato.check.ts`

`astro check` solo revisa el paquete al que apunta `@concurso` en `tsconfig`, el docente. Este archivo hace que revise también el tuyo: asigna tu `entrenamiento.ts` a `EntrenamientoPaquete<Componente>` y tu `SeccionTramites` a `() => JSX.Element | null`. Solo usa imports relativos y del motor. Copia el de `concursos/prueba/contrato.check.ts`.

## `islas/SeccionTramites.tsx`

Exporta `SeccionTramites(): JSX.Element | null`, la sección de trámites que Mi ruta pinta al final. Un paquete sin trámites devuelve `null`.

## `paginas/` y `contenido/`

- `paginas/`: las páginas propias, en `.astro`, cada una declarada en `paquete.json.paginas`. Importan el motor con `@motor/…` y el paquete por ruta relativa, y enlazan con `enlace()` de `@motor/lib/rutas` para que lleven la base. La portada (`/`) es obligatoria.
- `contenido/`: una carpeta por colección. El motor la lee con los esquemas de `src/lib/esquemas.ts`, restringidos a los componentes, contextos y áreas del paquete. Una colección que no existe queda vacía.

| Carpeta | Qué guarda |
|---|---|
| `fuentes/*.yaml` | las fuentes que cita el contenido; se nombran por su id (el nombre del archivo) |
| `lecciones/**/*.mdx` | las lecciones; las de `lecciones/aprende/` salen en `/aprende/` |
| `fichas/*.mdx` | fichas de entidades (componente `tramite`) |
| `preguntas/<componente>/*.yaml` | preguntas de práctica, con el número de opciones de `FORMATO_PRUEBA` |
| `casos/<componente>/*.yaml` | textos que comparten varias preguntas |
| `tarjetas/<componente>/*.yaml` | tarjetas del repaso espaciado |

`tests/contenido/integridad.test.ts` revisa el contenido de cada paquete que tenga `paquete.ts` y `contenido/`, con sus propios esquemas, ejes y formato. El contenido tiene licencia CC BY-SA 4.0.

## Almacenes con el id

El progreso se guarda en el dispositivo y cada paquete tiene el suyo, para que dos sitios en el mismo navegador no se mezclen:

- `almacen.progreso`, la base de IndexedDB, empieza por `<id>-` (por ejemplo `prueba-progreso`).
- `almacen.prefijoClaves`, el prefijo de las claves de `localStorage` (`<prefijo>:…`), es el id.

La única excepción es `docente-2026`, que conserva `cd-progreso` y `cd` para no perder el progreso ya guardado.

## Lo que revisa el verificador

`node scripts/verificar-paquete.mjs <id>` falla, con el motivo, si:

1. `paquete.json` no cumple el contrato, o falta `contrato.check.ts`.
2. Fuera del docente, `almacen.progreso` no empieza por `<id>-`, `almacen.prefijoClaves` no es el id, o alguno coincide con el de otro paquete.
3. Con entrenamiento, `componentes` está vacío; sin él, no lo está.
4. El build falla.
5. Falta la portada. Con entrenamiento, falta `entrenar/index.html`, la práctica de algún componente, o su banco (`entrenar/banco/<componente>.json`) no tiene preguntas. Sin entrenamiento, la salida tiene `entrenar/` o `aprende/`.
6. El manifiesto no tiene `start_url` y `scope` iguales a `<base>/`.
7. Algún enlace interno (`href` o `src`) no empieza por la base o no lleva a nada de la salida: debe existir `<ruta>` o `<ruta>index.html`.
8. Fuera del docente, alguna página dice "docente" o "Lengua Castellana", o lo dice algún valor de los `.json` de `entrenar/`.
9. Algún `.html` o `.json` no está en el precaché de `sw.js`. Workbox omite en silencio lo que pasa de 2 MiB, y lo que no está ahí no abre sin conexión. Se exceptúa el `404.html` de la raíz, que se deja fuera a propósito.
10. Alguna URL del precaché no es un archivo servible: `404/`, o una carpeta `X/` sin `X/index.html`. GitHub Pages la responde con 404, Workbox no instala el service worker y nada abre sin conexión.

`npm run test:e2e:paquetes` compila `prueba` con el verificador, lo sirve bajo su base y comprueba en el navegador que su progreso queda en `prueba-progreso` y no en el del docente. También construye la publicación combinada (`npm run construir:publicacion`: el docente en la raíz y el CAR en `car/`) y comprueba que los dos service workers, manifiestos y almacenes no se estorban.
