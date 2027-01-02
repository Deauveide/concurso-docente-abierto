import { useEffect, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { cargarBanco } from '../lib/banco';
import type { ComponentePractica } from '../lib/esquemas';
import { fechaColombia } from '../lib/fechas';
import { contarPorRepasar } from '../lib/lecciones';
import { calcularMemoria } from '../lib/memoria';
import { obtenerProgreso } from '../lib/progreso';

interface Props {
  /** Id de la lección, como `aprende/<componente>/<slug>`. */
  leccion: string;
  componente: ComponentePractica;
}

/** Cuántas preguntas de un tema toca repasar hoy. Si no hay ninguna o el banco no carga, no dice nada. */
export function PorRepasar({ leccion, componente }: Props): JSX.Element | null {
  const [cuantas, setCuantas] = useState(0);

  useEffect(() => {
    let cancelado = false;
    Promise.all([cargarBanco(componente), obtenerProgreso()])
      .then(([banco, progreso]) => {
        if (cancelado) return;
        const propias = banco.preguntas.filter((p) => p.leccion?.id === leccion);
        setCuantas(contarPorRepasar(propias, calcularMemoria(progreso.intentos(), fechaColombia(new Date()))));
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [leccion, componente]);

  if (cuantas === 0) return null;
  return <p class="por-repasar">{cuantas === 1 ? '1 pregunta por repasar' : `${cuantas} preguntas por repasar`}</p>;
}
