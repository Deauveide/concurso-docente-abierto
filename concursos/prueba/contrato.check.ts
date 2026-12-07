// Lo revisa `astro check`: este paquete cumple el contrato del motor. Solo imports relativos y del motor,
// porque en `tsconfig` `@concurso` apunta al docente y aquí se revisa este paquete.
import type { JSX } from 'preact';
import type { EntrenamientoPaquete } from '@motor/motor/entrenamiento';
import * as Entrenamiento from './entrenamiento';
import { SeccionTramites } from './islas/SeccionTramites';
import { PAQUETE } from './paquete';

type Componente = (typeof PAQUETE.componentes)[number]['id'];

const _e: EntrenamientoPaquete<Componente> = Entrenamiento;
const _t: () => JSX.Element | null = SeccionTramites;
