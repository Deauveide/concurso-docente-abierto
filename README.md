# Concurso Docente Abierto

Plataforma gratuita y abierta para preparar el concurso de méritos docente de la CNSC (Procesos de Selección 2917 a 3006 de 2026). Es un sitio estático que funciona sin conexión y se opone a los cursos pagos: lo que se produce aquí queda abierto.

En esta primera fase reúne los trámites del concurso, explicados con su fuente oficial, una calculadora de antecedentes y un comparador de entidades con fichas territoriales. Los temas de las pruebas y la estrategia de preparación llegarán en fases siguientes.

## Cómo correr el proyecto

Requiere Node.js 24 o posterior.

```bash
npm i
npm run dev        # servidor de desarrollo
npm test           # pruebas unitarias (Vitest)
npm run check      # verificación de tipos y de Astro (debe terminar sin errores)
npm run test:e2e   # pruebas de extremo a extremo (Playwright)
```

El motor (`src/`) compila el paquete de un concurso (`concursos/<id>/`), que se elige con la variable `CONCURSO` (por defecto, `docente-2026`). `npm run verificar:paquetes` compila cada paquete y revisa que su sitio sea solo suyo.

## Licencias

- Código: MIT (`LICENSE`).
- Contenido (`concursos/*/contenido/` y `concursos/*/datos/`): CC BY-SA 4.0 (`LICENSE-CONTENIDO.md`), con atribución a «Colaboradores de Concurso Docente Abierto».

## Cómo aportar

Abre un issue en el repositorio para proponer correcciones, nuevas fuentes o mejoras. Cada lección y cada ficha tienen un botón «Sugerir corrección o aporte» que abre el issue con la pieza ya indicada.

Todo aporte sobre normas, fechas o cifras debe citar la fuente primaria: el acuerdo de convocatoria, el Anexo Técnico, la resolución o el decreto, con su artículo o numeral. Las fuentes secundarias, como noticias o blogs, solo sirven para contrastar.
