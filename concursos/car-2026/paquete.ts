import { definirPaquete, type PaqueteJson } from '@motor/motor/paquete';
import paqueteJson from './paquete.json' with { type: 'json' };

/**
 * El proceso de selección de las 33 Corporaciones Autónomas Regionales (CAR). La práctica cubre las dos pruebas
 * escritas: las competencias comportamentales y, para la funcional, una base común y un componente de territorio.
 */
export const PAQUETE = definirPaquete({
  json: paqueteJson as PaqueteJson,
  componentes: [
    { id: 'comportamentales', nombre: 'Competencias comportamentales' },
    { id: 'base-comun', nombre: 'Funcional: base común de una CAR' },
    { id: 'territorio-ambiente', nombre: 'Funcional: territorio y ambiente' },
  ],
  otrosComponentes: ['tramite'],
  areas: {},
  areaActiva: null,
  contextos: [
    { id: 'rural', nombre: 'Rural' },
    { id: 'urbano', nombre: 'Urbano' },
    { id: 'periurbano', nombre: 'Borde urbano y rural' },
    { id: 'costero', nombre: 'Costero' },
    { id: 'alta-montana', nombre: 'Alta montaña' },
    { id: 'etnico-indigena', nombre: 'Étnico: indígena' },
    { id: 'etnico-afro', nombre: 'Étnico: afrocolombiano' },
  ],
  almacen: { progreso: 'car-2026-progreso', prefijoClaves: 'car-2026' },
  // El mínimo de 65,00 de la funcional compara a cada persona con los admitidos a su empleo: no se muestra junto a un
  // porcentaje de aciertos. Los pesos cambian con el empleo y se explican en la lección de las pruebas.
  prueba: { titulo: 'Pruebas escritas', pesoEscrita: null, examenEstimadoInicio: null, minimoAprobatorio: null },
});
