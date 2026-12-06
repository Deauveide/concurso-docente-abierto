import { definirPaquete, type PaqueteJson } from '../../src/motor/paquete';
import paqueteJson from './paquete.json' with { type: 'json' };

export const PAQUETE = definirPaquete({
  // El JSON infiere `idioma: string`; el literal 'es-CO' lo fija la interfaz.
  json: paqueteJson as PaqueteJson,
  componentes: [
    { id: 'lectura-critica', nombre: 'Lectura crítica' },
    { id: 'razonamiento-cuantitativo', nombre: 'Razonamiento cuantitativo' },
    { id: 'competencias-blandas', nombre: 'Competencias blandas' },
    { id: 'pedagogico', nombre: 'Pedagogía y normativa' },
    { id: 'disciplinar', nombre: 'Disciplinar' },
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
  prueba: { pesoEscrita: 0.55, examenEstimadoInicio: '2027-08-01' },
});
