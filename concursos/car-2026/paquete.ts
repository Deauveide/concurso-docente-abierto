import { definirPaquete, type PaqueteJson } from '@motor/motor/paquete';
import paqueteJson from './paquete.json' with { type: 'json' };

/**
 * El proceso de selección de las 33 Corporaciones Autónomas Regionales (CAR). Todavía no tiene práctica: sin
 * entrenamiento no hay componentes, áreas ni contextos. Los trámites del concurso son su contenido.
 */
export const PAQUETE = definirPaquete({
  json: paqueteJson as PaqueteJson,
  componentes: [],
  otrosComponentes: ['tramite'],
  areas: {},
  areaActiva: null,
  contextos: [],
  almacen: { progreso: 'car-2026-progreso', prefijoClaves: 'car-2026' },
  prueba: { pesoEscrita: null, examenEstimadoInicio: null, minimoAprobatorio: null },
});
