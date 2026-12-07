import { definirPaquete, type PaqueteJson } from '@motor/motor/paquete';
import paqueteJson from './paquete.json' with { type: 'json' };
import { CONCURSO } from './concurso';

export const PAQUETE = definirPaquete({
  // El JSON infiere `idioma: string`; el literal 'es-CO' lo fija la interfaz.
  json: paqueteJson as PaqueteJson,
  componentes: [
    { id: 'lectura-critica', nombre: 'Lectura crítica' },
    { id: 'razonamiento-cuantitativo', nombre: 'Razonamiento cuantitativo' },
    { id: 'competencias-blandas', nombre: 'Competencias blandas' },
    { id: 'pedagogico', nombre: 'Pedagogía y normativa' },
    { id: 'disciplinar', nombre: 'Disciplinar', porArea: true },
  ],
  otrosComponentes: ['tramite', 'entrevista', 'psicotecnica'],
  areas: { 'lengua-castellana': 'Lengua Castellana' },
  areaActiva: 'lengua-castellana',
  contextos: [
    { id: 'rural', nombre: 'Rural' },
    { id: 'urbano', nombre: 'Urbano' },
    { id: 'etnico-indigena', nombre: 'Étnico: indígena' },
    { id: 'etnico-afro', nombre: 'Étnico: afrocolombiano' },
    { id: 'etnico-raizal', nombre: 'Étnico: raizal' },
    { id: 'etnico-rom', nombre: 'Étnico: Rrom' },
    { id: 'frontera', nombre: 'Frontera' },
    { id: 'conflicto-posconflicto', nombre: 'Conflicto y posconflicto' },
    { id: 'ambiental', nombre: 'Ambiental' },
    { id: 'migracion', nombre: 'Migración' },
    { id: 'discapacidad-inclusion', nombre: 'Discapacidad e inclusión' },
  ],
  almacen: { progreso: 'cd-progreso', prefijoClaves: 'cd' },
  // Una sola fuente: los datos de la prueba salen de `CONCURSO`.
  prueba: {
    pesoEscrita: CONCURSO.ponderacionDocente.aptitudes,
    examenEstimadoInicio: CONCURSO.examenEstimadoInicio,
    minimoAprobatorio: { puntaje: CONCURSO.minimoAprobatorioDocente, cita: 'Acuerdo, art. 13' },
  },
});
