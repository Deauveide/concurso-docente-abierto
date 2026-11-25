import { describe, it, expect } from 'vitest';
import { enlaceRepaso, unirRuta } from '../../src/lib/rutas';

describe('unirRuta', () => {
  it('une base con barra final', () =>
    expect(unirRuta('/concurso-docente-abierto/', '/ruta/etapas/')).toBe('/concurso-docente-abierto/ruta/etapas/'));
  it('une base sin barra final', () =>
    expect(unirRuta('/concurso-docente-abierto', 'ruta/')).toBe('/concurso-docente-abierto/ruta/'));
  it('raíz', () => expect(unirRuta('/', '/')).toBe('/'));
  it('agrega barra final a páginas', () => expect(unirRuta('/base/', 'entidades')).toBe('/base/entidades/'));
  it('no agrega barra a archivos', () => expect(unirRuta('/base/', 'icono.svg')).toBe('/base/icono.svg'));
});

describe('enlaceRepaso', () => {
  it('lleva a la lección del componente cuando existe', () =>
    expect(enlaceRepaso('pedagogico', ['pedagogico', 'lectura-critica'])).toMatch(
      /\/aprende\/pedagogico\/que-evalua\/$/
    ));
  it('sin lección, lleva a la práctica del componente', () =>
    expect(enlaceRepaso('disciplinar', ['pedagogico'])).toMatch(/\/entrenar\/practica\/disciplinar\/$/));
  it('respeta el prefijo base del sitio', () =>
    expect(enlaceRepaso('disciplinar', [])).toBe(unirRuta(import.meta.env.BASE_URL, '/entrenar/practica/disciplinar/')));
});
