import { useEffect, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { claveCronometroOculto, formatearCronometro } from '../../lib/tiempo';

function leerOculto(): boolean {
  try {
    return window.localStorage.getItem(claveCronometroOculto()) === '1';
  } catch {
    return false;
  }
}

function guardarOculto(oculto: boolean): void {
  try {
    if (oculto) window.localStorage.setItem(claveCronometroOculto(), '1');
    else window.localStorage.removeItem(claveCronometroOculto());
  } catch {
    // Sin almacenamiento la preferencia vale solo para esta visita.
  }
}

/** Reloj de la pregunta en curso. No corta la pregunta; se puede ocultar y la preferencia se recuerda. */
export function Cronometro({ desde }: { desde: number }): JSX.Element {
  const [ahora, setAhora] = useState(() => Date.now());
  const [oculto, setOculto] = useState(leerOculto);

  useEffect(() => {
    if (oculto) return;
    const tic = () => setAhora(Date.now());
    tic();
    const reloj = setInterval(tic, 1000);
    return () => clearInterval(reloj);
  }, [oculto, desde]);

  function alternar() {
    const nuevo = !oculto;
    setOculto(nuevo);
    guardarOculto(nuevo);
  }

  return (
    <div class="cronometro">
      {!oculto && (
        <span class="cronometro-tiempo" role="timer" aria-live="off">
          {formatearCronometro(ahora - desde)}
        </span>
      )}
      {/* Sin aria-pressed: la etiqueta ya dice la acción, y con ella el lector leería el estado al revés. */}
      <button type="button" class="cronometro-boton" onClick={alternar}>
        {oculto ? 'Mostrar cronómetro' : 'Ocultar cronómetro'}
      </button>
    </div>
  );
}
