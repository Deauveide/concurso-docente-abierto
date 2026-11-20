import { describe, it, expect } from 'vitest';
import { unirRuta } from '../../src/lib/rutas';

describe('unirRuta', () => {
  it('une base con barra final', () =>
    expect(unirRuta('/concurso-docente-abierto/', '/ruta/etapas/')).toBe('/concurso-docente-abierto/ruta/etapas/'));
  it('une base sin barra final', () =>
    expect(unirRuta('/concurso-docente-abierto', 'ruta/')).toBe('/concurso-docente-abierto/ruta/'));
  it('raíz', () => expect(unirRuta('/', '/')).toBe('/'));
  it('agrega barra final a páginas', () => expect(unirRuta('/base/', 'entidades')).toBe('/base/entidades/'));
  it('no agrega barra a archivos', () => expect(unirRuta('/base/', 'icono.svg')).toBe('/base/icono.svg'));
});
