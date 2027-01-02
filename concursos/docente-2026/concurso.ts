import { validarVentana } from '@motor/lib/fechas';

export const CONCURSO = {
  procesos: '2917 a 3006 de 2026',
  inscripcion: {
    // Res. CNSC 11673 de 2026, art. 1.
    reservaDiscapacidad: validarVentana({
      inicio: '2026-11-23',
      cierre: '2027-01-15',
      mesAnunciado: null,
      consultadoEn: '2026-11-20',
    }),
    // Comunicado de la CNSC del 1 de diciembre de 2026. `consultadoEn` es el último día en que se leyeron sus avisos.
    abierta: validarVentana({ inicio: null, cierre: null, mesAnunciado: '2027-02', consultadoEn: '2027-01-01' }),
  },
  examenEstimadoInicio: '2027-08-01',
  examenEstimado: 'agosto–septiembre de 2027 (estimación no oficial)',
  ponderacionDocente: { aptitudes: 0.55, antecedentes: 0.3, entrevista: 0.1, psicotecnica: 0.05 },
  minimoAprobatorioDocente: 60,
  derechosParticipacion: '1,5 SMDLV',
};
