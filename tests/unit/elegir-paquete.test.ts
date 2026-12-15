import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { idConcursoActivo, leerPaqueteJson } from '../../src/motor/elegir-paquete.mjs';

/** La raíz de un caso de `tests/unit/datos/paquetes/`: allí vive `concursos/<id>/paquete.json`. */
const raizDe = (caso: string) => fileURLToPath(new URL(`./datos/paquetes/${caso}`, import.meta.url));

describe('idConcursoActivo', () => {
  it('sin CONCURSO elige el paquete docente', () => {
    expect(idConcursoActivo({})).toBe('docente-2026');
  });

  it('devuelve el id de CONCURSO cuando su paquete existe', () => {
    expect(idConcursoActivo({ CONCURSO: 'docente-2026' })).toBe('docente-2026');
  });

  it('falla con el id y la carpeta esperada si el paquete no existe', () => {
    expect(() => idConcursoActivo({ CONCURSO: 'no-existe' })).toThrow(/no-existe/);
    expect(() => idConcursoActivo({ CONCURSO: 'no-existe' })).toThrow('concursos/no-existe/paquete.json');
  });

  it('falla si el id tiene mayúsculas o espacios', () => {
    expect(() => idConcursoActivo({ CONCURSO: 'Docente 2026' })).toThrow();
  });

  it('falla si CONCURSO está vacío: no cae en silencio al docente', () => {
    expect(() => idConcursoActivo({ CONCURSO: '' })).toThrow();
  });
});

describe('leerPaqueteJson', () => {
  it('lee el paquete.json del paquete docente', () => {
    expect(leerPaqueteJson('docente-2026').sitio.base).toBe('/concurso-docente-abierto');
  });

  it('el docente declara la capacidad de entrenamiento', () => {
    expect(leerPaqueteJson('docente-2026').capacidades.entrenamiento).toBe(true);
  });

  it('el docente declara el cálculo rápido y CAR no', () => {
    expect(leerPaqueteJson('docente-2026').capacidades.calculoRapido).toBe(true);
    expect(leerPaqueteJson('car-2026').capacidades.calculoRapido).toBe(false);
  });

  it('el cálculo rápido sin la capacidad de entrenamiento falla con capacidades.calculoRapido', () => {
    const leer = () => leerPaqueteJson('calculo', raizDe('calculo-sin-entrenar'));
    expect(leer).toThrow('capacidades.calculoRapido');
  });

  it('sin sitio.base falla con la ruta del archivo y el camino del campo', () => {
    const leer = () => leerPaqueteJson('roto', raizDe('sin-base'));
    expect(leer).toThrow(/^concursos\/roto\/paquete\.json/);
    expect(leer).toThrow('sitio.base');
  });

  it('un JSON ilegible falla con la ruta del archivo', () => {
    expect(() => leerPaqueteJson('ilegible', raizDe('ilegible'))).toThrow(/^concursos\/ilegible\/paquete\.json/);
  });

  it('falla si sitio.id no coincide con la carpeta', () => {
    const leer = () => leerPaqueteJson('carpeta', raizDe('id-distinto'));
    expect(leer).toThrow('concursos/carpeta/paquete.json');
    expect(leer).toThrow('sitio.id');
  });

  it('falla si sitio.urlBase no termina en sitio.base', () => {
    expect(() => leerPaqueteJson('url', raizDe('url-sin-base'))).toThrow('sitio.urlBase');
  });

  it('sin la capacidad de entrenamiento, la navegación no puede enlazar a /entrenar/', () => {
    const leer = () => leerPaqueteJson('sin-entrenar', raizDe('nav-sin-capacidad'));
    expect(leer).toThrow('navegacion');
    expect(leer).toThrow('/entrenar/');
  });
});
