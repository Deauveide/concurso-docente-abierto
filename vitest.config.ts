/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// Las pruebas del motor corren sobre el paquete docente, aunque el shell exporte otro CONCURSO.
// Va antes de getViteConfig, que carga astro.config.mjs y elige el paquete con esta variable.
process.env.CONCURSO = 'docente-2026';

export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/contenido/**/*.test.ts', 'concursos/*/pruebas/**/*.test.ts'],
  },
});
