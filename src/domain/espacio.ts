import { errorCentimetros, leerCentimetros, normalizarTexto } from './medicion';

/** Medidas de una caja que representa un mueble u objeto. */
export interface Caja {
  id: string;
  nombre: string;
  anchoCm: number;
  largoCm: number;
  altoCm: number;
}

/** Un espacio medido (cuarto, bodega, hueco de pared) con las cajas que se quieren meter. */
export interface Espacio {
  id: string;
  nombre: string;
  anchoCm: number;
  largoCm: number;
  altoCm: number;
  cajas: Caja[];
  creadoEn: string;
  actualizadoEn: string;
}

export interface DatosMedidas {
  nombre: string;
  anchoCm: string;
  largoCm: string;
  altoCm: string;
}

export type CampoMedidas = keyof DatosMedidas;
export type ErroresMedidas = Partial<Record<CampoMedidas, string>>;

/** Sirve igual para el formulario de espacio y el de caja: los dos piden nombre y 3 medidas. */
export function validarMedidas(d: DatosMedidas): ErroresMedidas {
  const errores: ErroresMedidas = {};
  const nombre = normalizarTexto(d.nombre);
  if (!nombre) errores.nombre = 'Escribe un nombre.';
  else if (nombre.length > 50) errores.nombre = 'Usa máximo 50 caracteres.';

  const ancho = errorCentimetros(d.anchoCm, 'el ancho');
  const largo = errorCentimetros(d.largoCm, 'el largo');
  const alto = errorCentimetros(d.altoCm, 'el alto');
  if (ancho) errores.anchoCm = ancho;
  if (largo) errores.largoCm = largo;
  if (alto) errores.altoCm = alto;
  return errores;
}

export function leerMedidas(d: DatosMedidas) {
  return {
    nombre: normalizarTexto(d.nombre),
    anchoCm: leerCentimetros(d.anchoCm),
    largoCm: leerCentimetros(d.largoCm),
    altoCm: leerCentimetros(d.altoCm),
  };
}

export interface ResultadoCabe {
  cabe: boolean;
  /** true si solo cabe girándola 90° sobre el piso. */
  girada: boolean;
  /** Qué medida no alcanza, para explicarle al usuario. */
  motivo?: string;
}

type Medidas = Pick<Caja, 'anchoCm' | 'largoCm' | 'altoCm'>;

/** Revisa si una caja cabe sola en el espacio, apoyada en el piso y permitiendo girarla. */
export function cabeCaja(espacio: Medidas, caja: Medidas): ResultadoCabe {
  if (caja.altoCm > espacio.altoCm) {
    return { cabe: false, girada: false, motivo: `Sobran ${redondear(caja.altoCm - espacio.altoCm)} cm de alto.` };
  }
  if (caja.anchoCm <= espacio.anchoCm && caja.largoCm <= espacio.largoCm) return { cabe: true, girada: false };
  if (caja.largoCm <= espacio.anchoCm && caja.anchoCm <= espacio.largoCm) return { cabe: true, girada: true };

  const sobraAncho = Math.max(0, caja.anchoCm - espacio.anchoCm);
  const sobraLargo = Math.max(0, caja.largoCm - espacio.largoCm);
  const motivo = sobraAncho >= sobraLargo
    ? `Sobran ${redondear(sobraAncho)} cm de ancho.`
    : `Sobran ${redondear(sobraLargo)} cm de largo.`;
  return { cabe: false, girada: false, motivo };
}

/** Porcentaje del piso que ocupan todas las cajas juntas (aproximado, no las acomoda). */
export function ocupacionPiso(espacio: Espacio): number {
  const piso = espacio.anchoCm * espacio.largoCm;
  if (piso <= 0) return 0;
  const usado = espacio.cajas.reduce((s, c) => s + c.anchoCm * c.largoCm, 0);
  return Math.round((usado / piso) * 100);
}

function redondear(n: number): string {
  return (Math.round(n * 10) / 10).toLocaleString('es-MX');
}
