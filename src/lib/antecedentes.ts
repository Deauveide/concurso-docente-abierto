export type NivelEducacion = 'licenciatura' | 'especializacion' | 'maestria' | 'doctorado';
export type NivelOtraArea = 'profesional' | 'especializacion' | 'maestria' | 'doctorado';

export interface PerfilAntecedentes {
  /** Adicionales al requisito mínimo, en ciencias de la educación afines. */
  titulosEducacion: NivelEducacion[];
  /** Adicionales al requisito mínimo, en otras áreas. */
  titulosOtrasAreas: NivelOtraArea[];
  saberProQuintil: 1 | 2 | 3 | 4 | 5 | null;
  segundaLenguaB2: boolean;
  cursosFormacion: number;
  /** Docencia escolar en el área. */
  aniosDocenciaRelacionada: number;
  aniosDocenciaUniversitaria: number;
  aniosOtrosCargosDocentes: number;
  aniosProyectosEducativos: number;
}

export interface Supuestos {
  docenciaUniversitaria: 'relacionada' | 'otros-cargos';
}

export interface DesgloseFactor {
  factor: 1 | 2 | 3 | 4 | 5 | 6;
  nombre: string;
  puntos: number;
  tope: number;
}

export interface ResultadoAntecedentes {
  supuestos: Supuestos;
  total: number;
  aporteAlTotal: number;
  desglose: DesgloseFactor[];
}

/** Valores del Anexo Técnico 5.1.4 a 5.1.10 (verificados en la Task 5 del plan). */
export const TABLA_DOCENTE_AULA = {
  peso: 0.3,
  f1Fijo: 5,
  f2: { licenciatura: 10, especializacion: 14, maestria: 18, doctorado: 25, tope: 25 },
  f3: { profesional: 4, especializacion: 6, maestria: 8, doctorado: 10, tope: 10 },
  f4: { quintil5: 9, quintil4: 3, segundaLenguaB2: 6, tope: 15 },
  f5: { tope: 5 },
  f6: {
    puntosPorAnioRelacionada: 4,
    topeRelacionada: 20,
    puntosPorAnioOtros: 3,
    topeOtros: 15,
    puntosPorAnioProyectos: 1,
    topeProyectos: 5,
    tope: 40,
  },
} as const;

/** Trunca a 2 decimales sin el error de coma flotante (2.35 sigue siendo 2.35). */
export function truncar2(x: number): number {
  return Math.trunc(Number((x * 100).toFixed(6))) / 100;
}

function redondeo2(x: number): number {
  return Math.round(x * 100) / 100;
}

function anios(x: number): number {
  return Number.isFinite(x) ? Math.max(x, 0) : 0;
}

function sumarHastaTope(valores: number[], tope: number): number {
  return Math.min(
    valores.reduce((a, b) => a + b, 0),
    tope,
  );
}

export function calcularAntecedentes(perfil: PerfilAntecedentes, supuestos: Supuestos): ResultadoAntecedentes {
  const t = TABLA_DOCENTE_AULA;
  const universitaria = anios(perfil.aniosDocenciaUniversitaria);
  const univComoRelacionada = supuestos.docenciaUniversitaria === 'relacionada';

  const R = anios(perfil.aniosDocenciaRelacionada) + (univComoRelacionada ? universitaria : 0);
  const O =
    anios(perfil.aniosOtrosCargosDocentes) + (univComoRelacionada ? 0 : universitaria) + Math.max(R - 5, 0);
  const P = anios(perfil.aniosProyectosEducativos);

  const pR = Math.min(truncar2(R) * t.f6.puntosPorAnioRelacionada, t.f6.topeRelacionada);
  const pO = Math.min(truncar2(O) * t.f6.puntosPorAnioOtros, t.f6.topeOtros);
  const pP = Math.min(truncar2(P) * t.f6.puntosPorAnioProyectos, t.f6.topeProyectos);

  const f4 =
    (perfil.saberProQuintil === 5 ? t.f4.quintil5 : perfil.saberProQuintil === 4 ? t.f4.quintil4 : 0) +
    (perfil.segundaLenguaB2 ? t.f4.segundaLenguaB2 : 0);

  const desglose: DesgloseFactor[] = [
    { factor: 1, nombre: 'Educación formal mínima', puntos: t.f1Fijo, tope: 5 },
    {
      factor: 2,
      nombre: 'Educación adicional en ciencias de la educación',
      puntos: sumarHastaTope(
        perfil.titulosEducacion.map((n) => t.f2[n]),
        t.f2.tope,
      ),
      tope: t.f2.tope,
    },
    {
      factor: 3,
      nombre: 'Educación adicional en otras áreas',
      puntos: sumarHastaTope(
        perfil.titulosOtrasAreas.map((n) => t.f3[n]),
        t.f3.tope,
      ),
      tope: t.f3.tope,
    },
    { factor: 4, nombre: 'Saber Pro y segunda lengua', puntos: Math.min(f4, t.f4.tope), tope: t.f4.tope },
    {
      factor: 5,
      nombre: 'Formación continua',
      puntos: Math.min(Math.floor(Math.max(perfil.cursosFormacion, 0)), t.f5.tope),
      tope: t.f5.tope,
    },
    { factor: 6, nombre: 'Experiencia', puntos: Math.min(pR + pO + pP, t.f6.tope), tope: t.f6.tope },
  ].map((d) => ({ ...d, puntos: redondeo2(d.puntos) })) as DesgloseFactor[];

  const total = redondeo2(desglose.reduce((suma, d) => suma + d.puntos, 0));
  return { supuestos, total, aporteAlTotal: redondeo2(total * t.peso), desglose };
}

export function rangoAntecedentes(perfil: PerfilAntecedentes): {
  minimo: ResultadoAntecedentes;
  maximo: ResultadoAntecedentes;
} {
  const a = calcularAntecedentes(perfil, { docenciaUniversitaria: 'relacionada' });
  const b = calcularAntecedentes(perfil, { docenciaUniversitaria: 'otros-cargos' });
  return a.total <= b.total ? { minimo: a, maximo: b } : { minimo: b, maximo: a };
}
