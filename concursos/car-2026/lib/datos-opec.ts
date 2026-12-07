import crudo from '../datos/opec-car.json?raw';
import { esquemaDatosOpecCar, type DatosOpecCar } from './opec';

/**
 * Los datos de la OPEC CAR, validados al compilar. Solo para páginas y endpoints: se lee como texto para que ni el
 * cliente ni `astro check` carguen el JSON completo como módulo.
 */
export const DATOS_OPEC_CAR: DatosOpecCar = esquemaDatosOpecCar.parse(JSON.parse(crudo));
