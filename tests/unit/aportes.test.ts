import { describe, it, expect } from 'vitest';
import { urlAporte } from '../../src/lib/aportes';

describe('urlAporte', () => {
  it('arma el enlace para abrir un issue con la pieza y la página', () => {
    const u = new URL(
      urlAporte(
        { owner: 'Deauveide', nombre: 'concurso-docente-abierto' },
        {
          id: 'ruta/etapas',
          titulo: 'Las etapas del concurso',
          url: 'https://deauveide.github.io/concurso-docente-abierto/ruta/etapas/',
        },
      ),
    );
    expect(u.origin + u.pathname).toBe(
      'https://github.com/Deauveide/concurso-docente-abierto/issues/new',
    );
    expect(u.searchParams.get('title')).toBe('[Aporte] Las etapas del concurso');
    expect(u.searchParams.get('labels')).toBe('aporte');
    expect(u.searchParams.get('body')).toContain('Pieza: ruta/etapas');
    expect(u.searchParams.get('body')).toContain(
      'Página: https://deauveide.github.io/concurso-docente-abierto/ruta/etapas/',
    );
    expect(u.searchParams.get('body')).toContain(
      '¿Qué corregirías o aportarías? Si puedes, cita la fuente.',
    );
  });
});
