import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HECHOS_CAR } from '../hechos';
import { buscarPorNbc } from '../lib/buscador';
import { esquemaDatosOpecCar, type EmpleoIndice } from '../lib/opec';
import {
  calcularAntecedentesCar,
  empleoParaCalculo,
  pesoAntecedentes,
  TABLAS_CAR,
  type EmpleoParaCalculo,
  type PerfilCar,
  type ResultadoCar,
} from '../lib/antecedentes-car';

const datos = esquemaDatosOpecCar.parse(JSON.parse(readFileSync(join('concursos', 'car-2026', 'datos', 'opec-car.json'), 'utf8')));
const SIN_FILTRO = { nivel: null, corporacion: null, departamento: null, vacantesMin: 0 };

function empleoReal(opec: number): EmpleoIndice {
  const e = datos.empleos.find((x) => x.opec === opec);
  if (!e) throw new Error(`No está la OPEC ${opec} en los datos`);
  return e;
}

/** Un empleo profesional de una corporación sin prueba de ejecución, con 18 meses de experiencia profesional relacionada. */
const BASE: EmpleoParaCalculo = {
  opec: 1,
  corporacion: 'corpoboyaca',
  nivel: 'profesional',
  tipoExperiencia: 'profesional-relacionada',
  experienciaMeses: 18,
  reservaDiscapacidad: false,
  pruebaEjecucion: false,
  coincidePorAlternativa: false,
};

function perfil(p: Partial<PerfilCar> & { dias?: Partial<PerfilCar['diasAdicionales']> } = {}): PerfilCar {
  const { dias, ...resto } = p;
  return {
    titulos: [],
    horasEducacionInformal: 0,
    certificadosFormacionAcademica: 0,
    certificadosFormacionLaboral: 0,
    ...resto,
    diasAdicionales: { profesionalRelacionada: 0, profesional: 0, relacionada: 0, laboral: 0, ...dias },
  };
}

function aplica(r: ResultadoCar) {
  if (!r.aplica) throw new Error(`Se esperaba que aplicara: ${r.motivo}`);
  return r;
}

const puntos = (r: ResultadoCar, factor: RegExp) => {
  const d = aplica(r).desglose.find((x) => factor.test(x.factor));
  if (!d) throw new Error(`No está el factor ${factor}`);
  return d;
};

describe('calcularAntecedentesCar — nivel profesional (Anexo, 6.1.1, 6.2 y 6.5)', () => {
  it('maestría y especialización suman 20 + 10, con tope de 25', () => {
    expect(puntos(calcularAntecedentesCar(BASE, perfil({ titulos: ['maestria', 'especializacion'] })), /^Educación formal/)).toMatchObject({ puntos: 25, tope: 25 });
  });

  it('dos títulos del mismo nivel se suman: dos especializaciones dan 20 (Anexo, 6.2, «acumulables»)', () => {
    expect(puntos(calcularAntecedentesCar(BASE, perfil({ titulos: ['especializacion', 'especializacion'] })), /^Educación formal/).puntos).toBe(20);
  });

  it('80 horas de educación informal dan 2,5', () => {
    expect(puntos(calcularAntecedentesCar(BASE, perfil({ horasEducacionInformal: 80 })), /informal/i).puntos).toBe(2.5);
  });

  it('2 certificados de formación académica dan 10 y 1 de formación laboral da 5', () => {
    const r = calcularAntecedentesCar(BASE, perfil({ certificadosFormacionAcademica: 2, certificadosFormacionLaboral: 1 }));
    expect(puntos(r, /académica/i).puntos).toBe(10);
    expect(puntos(r, /laboral \(ETDH\)|formación laboral/i).puntos).toBe(5);
  });

  it('experiencia profesional, tope 15, grupo de 13 a 24 meses: 360 días → 7,50; 1.000 → 15; 100 → 2,08 truncado', () => {
    const exp = (dias: number) => puntos(calcularAntecedentesCar(BASE, perfil({ dias: { profesional: dias } })), /^Experiencia profesional$/i);
    expect(exp(360)).toMatchObject({ puntos: 7.5, tope: 15 });
    expect(exp(1000).puntos).toBe(15);
    expect(exp(100).puntos).toBe(2.08);
  });

  it('experiencia profesional relacionada, tope 40: 360 días del grupo 2 → 20', () => {
    const r = calcularAntecedentesCar(BASE, perfil({ dias: { profesionalRelacionada: 360 } }));
    expect(puntos(r, /relacionada/i)).toMatchObject({ puntos: 20, tope: 40 });
  });

  it('el excedente de la relacionada pasa a la profesional, no al revés (Anexo, 6.5)', () => {
    const r = calcularAntecedentesCar(BASE, perfil({ dias: { profesionalRelacionada: 1000 } }));
    expect(puntos(r, /relacionada/i).puntos).toBe(40);
    expect(puntos(r, /^Experiencia profesional$/i).puntos).toBe(5.83); // 280 × 15 / 720 = 5,833…
    const alReves = calcularAntecedentesCar(BASE, perfil({ dias: { profesional: 1000 } }));
    expect(puntos(alReves, /relacionada/i).puntos).toBe(0);
  });

  it('el total suma los factores y trunca a dos decimales', () => {
    const r = aplica(
      calcularAntecedentesCar(
        BASE,
        perfil({
          titulos: ['maestria', 'especializacion'],
          horasEducacionInformal: 80,
          certificadosFormacionAcademica: 2,
          certificadosFormacionLaboral: 1,
          dias: { profesional: 100 },
        }),
      ),
    );
    expect(r.total).toBe(44.58); // 25 + 2,5 + 10 + 5 + 2,08
    expect(r.provisional).toBe(false);
  });

  it('la tabla 6.1.2 (experiencia profesional) invierte los topes: 15 relacionada y 40 profesional', () => {
    const r = calcularAntecedentesCar({ ...BASE, tipoExperiencia: 'profesional' }, perfil({ dias: { profesional: 360 } }));
    expect(puntos(r, /relacionada/i).tope).toBe(15);
    expect(puntos(r, /^Experiencia profesional$/i)).toMatchObject({ puntos: 20, tope: 40 });
  });

  it('cada factor trae su cita', () => {
    for (const d of aplica(calcularAntecedentesCar(BASE, perfil())).desglose) expect(d.cita.trim().length, d.factor).toBeGreaterThan(0);
  });
});

describe('calcularAntecedentesCar — niveles técnico y asistencial', () => {
  const TECNICO: EmpleoParaCalculo = { ...BASE, nivel: 'tecnico', tipoExperiencia: 'relacionada', experienciaMeses: 6 };

  it('usa los puntajes técnicos del 6.2 y el tope de 20 en formal', () => {
    const r = calcularAntecedentesCar(
      TECNICO,
      perfil({ titulos: ['tecnologica', 'especializacion-tecnologica'], certificadosFormacionAcademica: 1, certificadosFormacionLaboral: 2, horasEducacionInformal: 160 }),
    );
    expect(puntos(r, /^Educación formal/)).toMatchObject({ puntos: 20, tope: 20 });
    expect(puntos(r, /académica/i)).toMatchObject({ puntos: 5, tope: 5 });
    expect(puntos(r, /formación laboral/i)).toMatchObject({ puntos: 20, tope: 20 });
    expect(puntos(r, /informal/i).puntos).toBe(5);
  });

  it('cada título técnico vale lo del 6.2: 20, 15, 10 y 5', () => {
    const formal = (t: PerfilCar['titulos'][number]) => puntos(calcularAntecedentesCar(TECNICO, perfil({ titulos: [t] })), /^Educación formal/).puntos;
    expect(formal('tecnologica')).toBe(20);
    expect(formal('tecnica-profesional')).toBe(15);
    expect(formal('especializacion-tecnologica')).toBe(10);
    expect(formal('especializacion-tecnica-profesional')).toBe(5);
  });

  it('experiencia del grupo 1 (360 días): 180 días relacionados → 20; 90 laborales → 2,5', () => {
    const r = calcularAntecedentesCar(TECNICO, perfil({ dias: { relacionada: 180, laboral: 90 } }));
    expect(puntos(r, /relacionada/i)).toMatchObject({ puntos: 20, tope: 40 });
    expect(puntos(r, /^Experiencia laboral$/i)).toMatchObject({ puntos: 2.5, tope: 10 });
  });

  it('dos especializaciones tecnológicas dan 10 + 10', () => {
    const r = calcularAntecedentesCar(TECNICO, perfil({ titulos: ['especializacion-tecnologica', 'especializacion-tecnologica'] }));
    expect(puntos(r, /^Educación formal/).puntos).toBe(20);
  });

  it('avisa que no suma la educación formal no finalizada', () => {
    expect(aplica(calcularAntecedentesCar(TECNICO, perfil())).avisos.join(' ')).toMatch(/no finalizada/);
  });

  it('los títulos de otro nivel no puntúan', () => {
    expect(puntos(calcularAntecedentesCar(TECNICO, perfil({ titulos: ['maestria'] })), /^Educación formal/).puntos).toBe(0);
  });
});

describe('calcularAntecedentesCar — bordes', () => {
  it("'no-requiere' → no aplica, con un motivo que dice que no requiere experiencia", () => {
    const r = calcularAntecedentesCar({ ...BASE, tipoExperiencia: 'no-requiere', experienciaMeses: 0 }, perfil());
    expect(r.aplica).toBe(false);
    if (!r.aplica) expect(r.motivo).toMatch(/no requiere experiencia/);
  });

  it("'no-requiere': «solo de las pruebas escritas» solo si no hay prueba de ejecución; si no se sabe, la nombra", () => {
    const sinExp = { ...BASE, tipoExperiencia: 'no-requiere' as const, experienciaMeses: 0 };
    const motivo = (pruebaEjecucion: boolean | null) => {
      const r = calcularAntecedentesCar({ ...sinExp, pruebaEjecucion }, perfil());
      if (r.aplica) throw new Error('Se esperaba que no aplicara');
      return r.motivo;
    };
    expect(motivo(false)).toMatch(/solo de las pruebas escritas/);
    expect(motivo(true)).not.toMatch(/solo de las pruebas escritas/);
    expect(motivo(true)).toMatch(/prueba de ejecución/);
    expect(motivo(null)).not.toMatch(/solo de las pruebas escritas/);
    expect(motivo(null)).toMatch(/prueba de ejecución/);
  });

  it('el aviso de la educación no finalizada cita solo el 6.2 en el caso general y el 6.4 en las reservadas', () => {
    const tec: EmpleoParaCalculo = { ...BASE, nivel: 'tecnico', tipoExperiencia: 'relacionada', experienciaMeses: 6 };
    const general = aplica(calcularAntecedentesCar(tec, perfil())).avisos.find((a) => /no finalizada/.test(a));
    expect(general).toMatch(/Anexo, 6\.2\)/);
    expect(general).not.toMatch(/6\.4/);
    const reservada = aplica(calcularAntecedentesCar({ ...tec, reservaDiscapacidad: true }, perfil())).avisos.find((a) => /no finalizada/.test(a));
    expect(reservada).toMatch(/6\.4/);
  });

  it('el aviso de la alternativa dice que el grupo y los máximos se fijan con el requisito principal', () => {
    const r = aplica(calcularAntecedentesCar({ ...BASE, coincidePorAlternativa: true }, perfil()));
    const aviso = r.avisos.find((a) => /alternativa/.test(a));
    expect(aviso).toMatch(/el grupo y los máximos se fijan con el requisito principal/);
    expect(aviso).not.toMatch(/solo suma lo que pase/);
  });

  it('prueba de ejecución → no aplica', () => {
    const r = calcularAntecedentesCar({ ...BASE, pruebaEjecucion: true }, perfil());
    expect(r.aplica).toBe(false);
    if (!r.aplica) expect(r.motivo).toMatch(/prueba de ejecución/);
  });

  it('prueba de ejecución desconocida → calcula y avisa citando el acuerdo de la corporación', () => {
    const r = aplica(calcularAntecedentesCar({ ...BASE, corporacion: 'cra', pruebaEjecucion: null }, perfil()));
    expect(r.avisos.join(' ')).toMatch(/Acuerdo 188/);
    expect(r.provisional).toBe(false);
  });

  it('vacante reservada para personas con discapacidad: solo educación, tablas 6.3.1 y 6.4 verificadas, sin provisional', () => {
    const r = aplica(
      calcularAntecedentesCar(
        { ...BASE, reservaDiscapacidad: true },
        perfil({
          titulos: ['maestria', 'especializacion'],
          horasEducacionInformal: 80,
          certificadosFormacionAcademica: 2,
          certificadosFormacionLaboral: 1,
          dias: { profesionalRelacionada: 900, profesional: 900 },
        }),
      ),
    );
    expect(r.desglose.map((d) => d.factor).join(' ')).not.toMatch(/Experiencia/);
    expect(puntos(r, /^Educación formal/)).toMatchObject({ puntos: 25, tope: 25 }); // 20 + 15, tope 25
    expect(puntos(r, /informal/i)).toMatchObject({ puntos: 17.5, tope: 35 });
    expect(puntos(r, /académica/i)).toMatchObject({ puntos: 20, tope: 20 });
    expect(puntos(r, /formación laboral/i)).toMatchObject({ puntos: 20, tope: 20 });
    expect(r.total).toBe(82.5);
    expect(r.provisional).toBe(false);
    expect(r.avisos.join(' ')).toMatch(/6\.3/);
  });

  it('vacante reservada: dos especializaciones dan 15 + 15, con tope de 25 (Anexo, 6.4)', () => {
    const r = calcularAntecedentesCar({ ...BASE, reservaDiscapacidad: true }, perfil({ titulos: ['especializacion', 'especializacion'] }));
    expect(puntos(r, /^Educación formal/)).toMatchObject({ puntos: 25, tope: 25 });
  });

  it('vacante reservada técnica: 25, 20, 15 y 10 por título; 1 certificado laboral da 10', () => {
    const tec: EmpleoParaCalculo = { ...BASE, nivel: 'asistencial', tipoExperiencia: 'laboral', experienciaMeses: 6, reservaDiscapacidad: true };
    expect(puntos(calcularAntecedentesCar(tec, perfil({ titulos: ['tecnologica'] })), /^Educación formal/).puntos).toBe(25);
    expect(puntos(calcularAntecedentesCar(tec, perfil({ titulos: ['especializacion-tecnica-profesional'] })), /^Educación formal/).puntos).toBe(10);
    expect(puntos(calcularAntecedentesCar(tec, perfil({ certificadosFormacionLaboral: 1 })), /formación laboral/i).puntos).toBe(10);
    expect(puntos(calcularAntecedentesCar(tec, perfil({ certificadosFormacionAcademica: 1 })), /académica/i).puntos).toBe(20);
  });

  it('vacante reservada sin las tablas 6.3 verificadas → provisional, con aviso que nombra el 6.3', () => {
    const tablas = { ...TABLAS_CAR, reserva: { ...TABLAS_CAR.reserva, verificado: false, nota: 'prueba' } };
    const r = aplica(calcularAntecedentesCar({ ...BASE, reservaDiscapacidad: true }, perfil(), tablas));
    expect(r.provisional).toBe(true);
    expect(r.avisos.join(' ')).toMatch(/6\.3/);
  });

  it('coincide por una alternativa → aviso que nombra el requisito principal', () => {
    const r = aplica(calcularAntecedentesCar({ ...BASE, coincidePorAlternativa: true }, perfil()));
    expect(r.avisos.join(' ')).toMatch(/requisito principal/);
  });

  it('un valor de tabla sin verificar → provisional', () => {
    const tablas = { ...TABLAS_CAR, educacion: { ...TABLAS_CAR.educacion, verificado: false, nota: 'prueba' } };
    expect(aplica(calcularAntecedentesCar(BASE, perfil(), tablas)).provisional).toBe(true);
    const grupos = { ...TABLAS_CAR, grupos: { ...TABLAS_CAR.grupos, verificado: false, nota: 'prueba' } };
    expect(aplica(calcularAntecedentesCar(BASE, perfil(), grupos)).provisional).toBe(true);
  });

  it('experiencia «relacionada O laboral» (tipo null) → provisional, con las dos tablas y sin escoger una', () => {
    const r = aplica(
      calcularAntecedentesCar({ ...BASE, nivel: 'tecnico', tipoExperiencia: null, experienciaMeses: 12 }, perfil({ dias: { relacionada: 360, laboral: 360 } })),
    );
    expect(r.provisional).toBe(true);
    expect(r.avisos.join(' ')).toMatch(/no precisa/);
    expect(r.alterno).not.toBeNull();
    // 6.1.1: relacionada 40 + laboral 10; 6.1.2: relacionada 10 + laboral 40. Los dos dan 50 con 360 días de cada una.
    expect(puntos(r, /relacionada/i).tope).toBe(40);
    expect(r.alterno?.desglose.find((d) => /relacionada/i.test(d.factor))?.tope).toBe(10);
  });

  it('sin el tipo null, no hay tabla alterna', () => {
    expect(aplica(calcularAntecedentesCar(BASE, perfil())).alterno).toBeNull();
  });

  it('valores negativos o no finitos cuentan como 0', () => {
    const r = aplica(calcularAntecedentesCar(BASE, perfil({ horasEducacionInformal: -5, dias: { profesional: Number.NaN } })));
    expect(r.total).toBe(0);
  });
});

describe('TABLAS_CAR', () => {
  it('toma los máximos y los grupos de HECHOS_CAR sin copiarlos', () => {
    expect(TABLAS_CAR.maximos).toBe(HECHOS_CAR.maximosAntecedentes);
    expect(TABLAS_CAR.grupos).toBe(HECHOS_CAR.gruposExperiencia);
    expect(TABLAS_CAR.educacion).toBe(HECHOS_CAR.puntajesEducacion);
    expect(TABLAS_CAR.reserva).toBe(HECHOS_CAR.antecedentesReserva);
  });

  it('cada tabla tiene cita, fuentes y está verificada contra el Anexo', () => {
    for (const [nombre, h] of Object.entries(TABLAS_CAR)) {
      expect(h.cita.length, nombre).toBeGreaterThan(0);
      expect(h.fuentes, nombre).toContain('anexo-tecnico-car-2026');
      expect(h.verificado, nombre).toBe(true);
    }
  });

  it('6.2, profesional: doctorado 25, maestría 20, especialización 10, profesional 15', () => {
    expect(HECHOS_CAR.puntajesEducacion.valor.profesional.titulos).toEqual({ doctorado: 25, maestria: 20, especializacion: 10, profesional: 15 });
  });

  it('6.3.1: máximos de 25, 35, 20 y 20, que suman 100', () => {
    const m = HECHOS_CAR.antecedentesReserva.valor.maximos;
    expect(m).toEqual({ educacionFormal: 25, educacionInformal: 35, etdhAcademica: 20, etdhLaboral: 20 });
  });
});

describe('empleoParaCalculo con la OPEC real', () => {
  it('OPEC 251069 (CVC, Profesional Universitario 2044-1): no requiere experiencia, no aplica', () => {
    const e = empleoParaCalculo(empleoReal(251069));
    expect(e).toMatchObject({ opec: 251069, corporacion: 'cvc', nivel: 'profesional', tipoExperiencia: 'no-requiere', reservaDiscapacidad: false, pruebaEjecucion: false, coincidePorAlternativa: false });
    const r = calcularAntecedentesCar(e, perfil({ titulos: ['maestria'] }));
    expect(r.aplica).toBe(false);
    if (!r.aplica) expect(r.motivo).toMatch(/no requiere experiencia/);
  });

  it('OPEC 251107 (CVC, Profesional Especializado 2028-17): 22 meses de profesional relacionada, peso 20 % de la Tabla No. 8 del Acuerdo 198', () => {
    const e = empleoParaCalculo(empleoReal(251107));
    expect(e).toMatchObject({ corporacion: 'cvc', nivel: 'profesional', tipoExperiencia: 'profesional-relacionada', experienciaMeses: 22, pruebaEjecucion: false });
    expect(pesoAntecedentes(e)).toEqual({ peso: 20, verificado: true, cita: HECHOS_CAR.porCorporacion.cvc.pruebasGeneral.cita });
    const r = aplica(calcularAntecedentesCar(e, perfil({ dias: { profesionalRelacionada: 720 } })));
    expect(puntos(r, /relacionada/i).puntos).toBe(40);
  });

  it('OPEC 251066 (CVC, reservada): peso 10 % de la Tabla No. 12 del Acuerdo 198', () => {
    const e = empleoParaCalculo(empleoReal(251066));
    expect(e.reservaDiscapacidad).toBe(true);
    expect(pesoAntecedentes(e)).toEqual({ peso: 10, verificado: true, cita: HECHOS_CAR.porCorporacion.cvc.pruebasReservaDiscapacidad.cita });
  });

  it('OPEC 251090 (CVC, Técnico Administrativo): la OPEC no dice si es el de la Tabla No. 11; queda null con el aviso', () => {
    const e = empleoParaCalculo(empleoReal(251090));
    expect(e.pruebaEjecucion).toBeNull();
    const r = aplica(calcularAntecedentesCar(e, perfil()));
    expect(r.avisos.join(' ')).toMatch(/Acuerdo 198.*Tabla No\. 11/);
  });

  it('OPEC 253361 (CVC, Conductor Mecánico sin experiencia): el motivo nombra la prueba de ejecución, no «solo las pruebas escritas»', () => {
    const e = empleoParaCalculo(empleoReal(253361));
    expect(e).toMatchObject({ tipoExperiencia: 'no-requiere', pruebaEjecucion: true });
    const r = calcularAntecedentesCar(e, perfil());
    expect(r.aplica).toBe(false);
    if (r.aplica) return;
    expect(r.motivo).not.toMatch(/solo de las pruebas escritas/);
    expect(r.motivo).toMatch(/prueba de ejecución/);
    expect(r.motivo).toMatch(/no requiere experiencia/);
  });

  it('OPEC 251067 (CVC, Técnico Administrativo reservado): el aviso no afirma el peso de la Tabla No. 11; el peso es el 10 % de la Tabla No. 12', () => {
    const e = empleoParaCalculo(empleoReal(251067));
    expect(e.reservaDiscapacidad).toBe(true);
    expect(pesoAntecedentes(e).peso).toBe(10);
    const r = aplica(calcularAntecedentesCar(e, perfil()));
    const aviso = r.avisos.find((a) => /Tabla No\. 11/.test(a));
    expect(aviso).toBeDefined();
    expect(aviso).not.toMatch(/pesan igual/);
    expect(aviso).not.toMatch(/20 %/);
    expect(aviso).toMatch(/reservada/);
    expect(aviso).toMatch(/10 %/);
  });

  it('los conductores mecánicos de la CVC presentan prueba de ejecución', () => {
    expect(empleoParaCalculo(empleoReal(255250)).pruebaEjecucion).toBe(true);
    expect(empleoParaCalculo(empleoReal(253361)).pruebaEjecucion).toBe(true);
  });

  it('un conductor mecánico con experiencia (CRA, OPEC 248321) no tiene antecedentes', () => {
    const e = empleoParaCalculo(empleoReal(248321));
    expect(e.pruebaEjecucion).toBe(true);
    expect(calcularAntecedentesCar(e, perfil()).aplica).toBe(false);
  });

  it('una corporación cuyo acuerdo no trae tabla de ejecución → false', () => {
    const boyaca = datos.empleos.find((x) => x.corporacion === 'CORPORACIÓN AUTÓNOMA REGIONAL DE BOYACÁ');
    expect(boyaca).toBeDefined();
    expect(empleoParaCalculo(boyaca!).pruebaEjecucion).toBe(false);
  });

  it('el nivel sale de la OPEC: Técnico y Asistencial', () => {
    expect(empleoParaCalculo(empleoReal(251090)).nivel).toBe('tecnico');
    expect(empleoParaCalculo(empleoReal(251083)).nivel).toBe('asistencial');
  });

  it('usa siempre la opción principal, aunque la persona coincida por una alternativa', () => {
    const { coincidencias } = buscarPorNbc(datos.empleos, 'INGENIERIA DE SISTEMAS, TELEMATICA Y AFINES', SIN_FILTRO);
    const soloAlternativa = coincidencias.find((c) => c.rutas.every((r) => r.opcion.origen === 'alternativa'));
    const conPrincipal = coincidencias.find((c) => c.rutas.some((r) => r.opcion.origen === 'principal'));
    expect(soloAlternativa).toBeDefined();
    expect(conPrincipal).toBeDefined();
    const e = empleoParaCalculo(soloAlternativa!.empleo, soloAlternativa!.rutas);
    const principal = soloAlternativa!.empleo.opciones[0];
    expect(e.coincidePorAlternativa).toBe(true);
    expect(e.experienciaMeses).toBe(principal.experienciaMeses);
    expect(e.tipoExperiencia).toBe(principal.tipoExperiencia);
    expect(empleoParaCalculo(conPrincipal!.empleo, conPrincipal!.rutas).coincidePorAlternativa).toBe(false);
    expect(empleoParaCalculo(soloAlternativa!.empleo).coincidePorAlternativa).toBe(false);
  });
});
