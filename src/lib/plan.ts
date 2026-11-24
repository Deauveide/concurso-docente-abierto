import { AREA_ACTIVA } from '../config/entrenamiento';
import { COMPONENTES_PRACTICA, type ComponentePractica } from './esquemas';
import { diasEntre, formatearFecha } from './fechas';
import { nombreComponente } from './nombres';
import type { Dominio } from './dominio';

export interface Accion {
  tipo: 'diagnostico' | 'repaso' | 'practica' | 'cuestionario' | 'simulacro';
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

  const sinDatos = COMPONENTES_PRACTICA.find((c) => e.dominio[c].estado === 'sin-datos');
  let elegido: ComponentePractica;
  let motivo: string;
  if (sinDatos) {
    elegido = sinDatos;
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

  if (e.ejeARepasar) {
    acciones.push({
      tipo: 'cuestionario',
      texto: `Haz un cuestionario de ${e.ejeARepasar.nombre}.`,
      ruta: `/entrenar/cuestionario/?componente=${e.ejeARepasar.componente}&eje=${e.ejeARepasar.id}`,
      componente: e.ejeARepasar.componente,
    });
  }

  const todosConDatos = !sinDatos;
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
