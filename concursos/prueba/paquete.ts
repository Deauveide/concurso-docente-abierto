import { definirPaquete, type PaqueteJson } from '@motor/motor/paquete';
import paqueteJson from './paquete.json' with { type: 'json' };

/** Paquete mínimo e inventado: prueba que el motor compila un concurso sin nada del docente. */
export const PAQUETE = definirPaquete({
  json: paqueteJson as PaqueteJson,
  componentes: [
    { id: 'basico', nombre: 'Componente básico' },
    { id: 'aplicado', nombre: 'Componente aplicado' },
  ],
  otrosComponentes: [],
  areas: {},
  areaActiva: null,
  contextos: [],
  almacen: { progreso: 'prueba-progreso', prefijoClaves: 'prueba' },
  prueba: { pesoEscrita: null, examenEstimadoInicio: null, minimoAprobatorio: null },
});
