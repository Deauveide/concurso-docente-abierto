import { AREA_ACTIVA } from '@concurso/entrenamiento';
import { COMPONENTES_PRACTICA, type ComponentePractica } from './esquemas';
import { diasEntre, formatearFecha } from './fechas';
import { nombreComponente } from './nombres';
import { formatearNumero } from './numeros';
import type { Dominio } from './dominio';
import { formatearMinutos, type Ritmo } from './ritmo';

export interface Accion {
  tipo: 'diagnostico' | 'repaso' | 'practica' | 'cuestionario' | 'simulacro' | 'velocidad';
  texto: string;
  /** Ruta interna sin el prefijo `base`; puede llevar una consulta (`?componente=…`). */
  ruta: string;
  componente?: ComponentePractica;
}

export interface EjePorRepasar {
  componente: ComponentePractica;
  id: string;
  nombre: string;
}

export interface EntradaPlan {
  dominio: Record<ComponentePractica, Dominio>;
  tarjetasPendientes: number;
  hizoDiagnostico: boolean;
  ultimoSimulacro: string | null;
  hoyISO: string;
  /** El eje con menos aciertos entre los que están por debajo del umbral, si lo hay. */
  ejeARepasar?: EjePorRepasar | null;
  /** Porcentaje por componente en el diagnóstico más reciente (`porcentajeDiagnostico`). */
  diagnostico?: Partial<Record<ComponentePractica, number>>;
  /** Minutos por pregunta de cada componente (`calcularRitmo`). */
  ritmo?: Record<ComponentePractica, Ritmo>;
  /** Minutos por pregunta que el paquete propone como meta. */
  meta?: number;
  /** El paquete ofrece el modo de cálculo rápido. */
  calculoRapido?: boolean;
}

const DIAS_ENTRE_SIMULACROS = 14;

/** Acciones del día, en orden de prioridad (Decisiones 13 y 17). */
export function sugerirPlan(e: EntradaPlan): Accion[] {
  if (!e.hizoDiagnostico) {
    return [
      {
        tipo: 'diagnostico',
        texto: 'Haz el diagnóstico para conocer tu punto de partida.',
        ruta: '/entrenar/diagnostico/',
      },
    ];
  }
  const acciones: Accion[] = [];
  if (e.tarjetasPendientes > 0) {
    acciones.push({
      tipo: 'repaso',
      texto: e.tarjetasPendientes === 1 ? 'Repasa 1 tarjeta.' : `Repasa ${e.tarjetasPendientes} tarjetas.`,
      ruta: '/entrenar/repaso/',
    });
  }

  // Regla R8: entre los componentes sin datos, primero el de menor porcentaje en el diagnóstico más
  // reciente; los que no salieron en él van después, en el orden de COMPONENTES_PRACTICA.
  const diagnostico = e.diagnostico ?? {};
  const sinDatos = COMPONENTES_PRACTICA.filter((c) => e.dominio[c].estado === 'sin-datos');
  const conDiagnostico = sinDatos
    .filter((c) => diagnostico[c] !== undefined)
    .sort((a, b) => (diagnostico[a] ?? 0) - (diagnostico[b] ?? 0));
  let elegido: ComponentePractica;
  let motivo: string;
  if (conDiagnostico.length > 0) {
    elegido = conDiagnostico[0];
    motivo = `en el diagnóstico acertaste ${formatearNumero(diagnostico[elegido] ?? 0)} %`;
  } else if (sinDatos.length > 0) {
    elegido = sinDatos[0];
    motivo = 'aún no hay datos suficientes';
  } else {
    elegido = COMPONENTES_PRACTICA.reduce((peor, c) => {
      const a = e.dominio[peor];
      const b = e.dominio[c];
      return a.estado === 'con-datos' && b.estado === 'con-datos' && b.porcentaje < a.porcentaje ? c : peor;
    });
    motivo = 'es tu componente con menos dominio';
  }
  acciones.push({
    tipo: 'practica',
    texto: `Practica ${nombreComponente(elegido, AREA_ACTIVA)}: ${motivo}.`,
    ruta: `/entrenar/practica/${elegido}/`,
    componente: elegido,
  });

  const velocidad = accionDeVelocidad(e);
  if (velocidad) acciones.push(velocidad);

  if (e.ejeARepasar) {
    acciones.push({
      tipo: 'cuestionario',
      texto: `Haz un cuestionario de ${e.ejeARepasar.nombre}.`,
      ruta: `/entrenar/cuestionario/?componente=${e.ejeARepasar.componente}&eje=${e.ejeARepasar.id}`,
      componente: e.ejeARepasar.componente,
    });
  }

  const todosConDatos = sinDatos.length === 0;
  const toca =
    e.ultimoSimulacro === null || diasEntre(e.ultimoSimulacro, e.hoyISO) >= DIAS_ENTRE_SIMULACROS;
  if (todosConDatos && toca) {
    acciones.push({
      tipo: 'simulacro',
      texto: 'Haz un simulacro cronometrado.',
      ruta: '/entrenar/simulacro/',
    });
  }
  return acciones;
}

/** A lo sumo una acción: práctica de velocidad para el componente que más pasa la meta de tiempo. */
function accionDeVelocidad(e: EntradaPlan): Accion | null {
  const { ritmo, meta } = e;
  // Una meta de cero o negativa no tiene sentido: no se sugiere nada en vez de comparar contra ella.
  if (!ritmo || meta === undefined || meta <= 0) return null;
  let lento: ComponentePractica | null = null;
  let minutos = meta;
  for (const c of COMPONENTES_PRACTICA) {
    const r = ritmo[c];
    if (r.estado === 'con-datos' && r.minutosPorPregunta > minutos) {
      lento = c;
      minutos = r.minutosPorPregunta;
    }
  }
  if (lento === null) return null;
  const cifras = `vas a ${formatearMinutos(minutos)} min por pregunta y la meta es ${formatearNumero(meta)}.`;
  if (lento === 'razonamiento-cuantitativo' && e.calculoRapido) {
    return {
      tipo: 'velocidad',
      texto: `Haz una ronda de cálculo rápido: ${cifras}`,
      ruta: '/entrenar/calculo-rapido/',
      componente: lento,
    };
  }
  return {
    tipo: 'velocidad',
    texto: `Haz un cuestionario con tiempo de ${nombreComponente(lento, AREA_ACTIVA)}: ${cifras}`,
    ruta: `/entrenar/cuestionario/?componente=${lento}&modo=prueba`,
    componente: lento,
  };
}

const AVISO = 'estimación no oficial';

/** Cuenta regresiva hasta el inicio de la ventana estimada del examen; `hoyISO` es el día de Colombia. */
export function textoCuentaRegresiva(hoyISO: string, examenISO: string): string {
  const dias = diasEntre(hoyISO, examenISO);
  if (dias < 0) return `Ya empezó la ventana estimada del examen (${AVISO}).`;
  if (dias === 0) return `Hoy empieza la ventana estimada del examen (${AVISO}).`;
  const fecha = formatearFecha(new Date(examenISO));
  const cuanto = dias === 1 ? 'Falta 1 día' : `Faltan ${dias} días`;
  return `${cuanto} para el inicio de la ventana estimada del examen (${fecha}; ${AVISO}).`;
}
