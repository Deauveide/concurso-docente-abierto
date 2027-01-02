import { describe, expect, it } from 'vitest';
import { PERFIL_VACIO } from '../lib/perfil-almacen';
import { accionesQueSuman } from '../lib/sumar-puntaje';
import type { PerfilAntecedentes } from '../lib/antecedentes';

const con = (cambios: Partial<PerfilAntecedentes>): PerfilAntecedentes => ({ ...PERFIL_VACIO, ...cambios });
const ids = (p: PerfilAntecedentes) => accionesQueSuman(p).map((a) => a.id);
const accion = (p: PerfilAntecedentes, id: string) => accionesQueSuman(p).find((a) => a.id === id);

describe('accionesQueSuman', () => {
  it('con el perfil vacío, de mayor a menor y la experiencia al final', () => {
    expect(accionesQueSuman(PERFIL_VACIO)).toEqual([
      { id: 'titulo', minimo: 3, maximo: 7.5 },
      { id: 'b2', minimo: 1.8, maximo: 1.8 },
      { id: 'curso', minimo: 0.3, maximo: 0.3 },
      { id: 'experiencia', minimo: 1.2, maximo: 1.2 },
    ]);
  });

  it('no ofrece lo que ya llegó al tope', () => {
    expect(ids(con({ cursosFormacion: 5 }))).not.toContain('curso');
    expect(ids(con({ cursosFormacion: 4 }))).toContain('curso');
    expect(ids(con({ segundaLenguaB2: true }))).not.toContain('b2');
    expect(ids(con({ titulosEducacion: ['doctorado'] }))).not.toContain('titulo');
  });

  it('del título adicional cuenta solo lo que falta para el tope, entre los que aún no tiene', () => {
    // Con maestría (18 de 25) quedan 7: cualquiera de los otros tres suma esos 7.
    expect(accion(con({ titulosEducacion: ['maestria'] }), 'titulo')).toEqual({ id: 'titulo', minimo: 2.1, maximo: 2.1 });
    // Con licenciatura (10) quedan 15: especialización 14, maestría o doctorado 15.
    expect(accion(con({ titulosEducacion: ['licenciatura'] }), 'titulo')).toEqual({ id: 'titulo', minimo: 4.2, maximo: 4.5 });
  });

  it('un año más, con cinco de docencia en el área, pasa a otros cargos docentes', () => {
    expect(accion(con({ aniosDocenciaRelacionada: 5 }), 'experiencia')).toEqual({ id: 'experiencia', minimo: 0.9, maximo: 0.9 });
  });

  it('si los dos supuestos de la docencia universitaria difieren, sale el rango', () => {
    // Relacionada: ya son 5 años y el nuevo vale 3; como otros cargos, el nuevo vale 4.
    expect(accion(con({ aniosDocenciaUniversitaria: 5 }), 'experiencia')).toEqual({ id: 'experiencia', minimo: 0.9, maximo: 1.2 });
  });

  it('con la experiencia en el tope, no la ofrece; y no cambia el perfil', () => {
    const lleno = con({ aniosDocenciaRelacionada: 20, aniosProyectosEducativos: 5 });
    const copia = structuredClone(lleno);
    expect(ids(lleno)).not.toContain('experiencia');
    expect(lleno).toEqual(copia);
  });
});
