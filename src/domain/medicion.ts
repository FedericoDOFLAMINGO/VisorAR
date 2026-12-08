export type OrigenMedicion = 'ar' | 'manual';

/** Una distancia medida entre dos puntos. Se guarda en users/{uid}/mediciones/{id}. */
export interface Medicion {
  id: string;
  nombre: string;
  distanciaCm: number;
  origen: OrigenMedicion;
  nota: string;
  creadaEn: string;
  actualizadaEn: string;
}

/** Lo que llena el usuario en el formulario. Los números llegan como texto. */
export interface DatosMedicion {
  nombre: string;
  distanciaCm: string;
  nota: string;
  origen: OrigenMedicion;
}

export type CampoMedicion = 'nombre' | 'distanciaCm' | 'nota';
export type ErroresMedicion = Partial<Record<CampoMedicion, string>>;

export const LIMITES = { minCm: 1, maxCm: 10_000 } as const;

export function normalizarTexto(t: string): string {
  return t.trim().replace(/\s+/g, ' ');
}

/** Convierte "123.4" o "123,4" a número con un decimal. NaN si no es número. */
export function leerCentimetros(texto: string): number {
  const limpio = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(limpio)) return Number.NaN;
  return Math.round(Number(limpio) * 10) / 10;
}

export function errorCentimetros(texto: string, etiqueta = 'la medida'): string | undefined {
  if (!texto.trim()) return `Escribe ${etiqueta} en centímetros.`;
  const n = leerCentimetros(texto);
  if (Number.isNaN(n)) return 'Usa solo números, por ejemplo 125.5';
  if (n < LIMITES.minCm) return `Debe ser al menos ${LIMITES.minCm} cm.`;
  if (n > LIMITES.maxCm) return `Debe ser máximo ${LIMITES.maxCm} cm (100 m).`;
  return undefined;
}

export function validarMedicion(d: DatosMedicion): ErroresMedicion {
  const errores: ErroresMedicion = {};
  const nombre = normalizarTexto(d.nombre);
  if (!nombre) errores.nombre = 'Ponle un nombre, por ejemplo "Pared de la sala".';
  else if (nombre.length > 50) errores.nombre = 'Usa máximo 50 caracteres.';

  const e = errorCentimetros(d.distanciaCm, 'la distancia');
  if (e) errores.distanciaCm = e;

  if (d.nota.trim().length > 200) errores.nota = 'Usa máximo 200 caracteres.';
  return errores;
}

export function formatoCm(cm: number): string {
  if (cm >= 100) return `${(cm / 100).toLocaleString('es-MX', { maximumFractionDigits: 2 })} m`;
  return `${cm.toLocaleString('es-MX', { maximumFractionDigits: 1 })} cm`;
}
