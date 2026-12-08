export interface DatosRegistro {
  nombre: string;
  correo: string;
  contrasena: string;
  confirmacion: string;
  aceptaAviso: boolean;
  finalidadesSecundarias: boolean;
}

export type CampoRegistro = 'nombre' | 'correo' | 'contrasena' | 'confirmacion' | 'aceptaAviso';
export type ErroresRegistro = Partial<Record<CampoRegistro, string>>;

export type CampoLogin = 'correo' | 'contrasena';
export type ErroresLogin = Partial<Record<CampoLogin, string>>;

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REGEX_NOMBRE = /^[\p{L}][\p{L}\s'.-]*$/u;

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}

export function normalizarNombre(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

export interface ReglasContrasena {
  longitud: boolean;
  mayuscula: boolean;
  minuscula: boolean;
  numero: boolean;
}

export function reglasContrasena(contrasena: string): ReglasContrasena {
  return {
    longitud: contrasena.length >= 8,
    mayuscula: /\p{Lu}/u.test(contrasena),
    minuscula: /\p{Ll}/u.test(contrasena),
    numero: /\d/.test(contrasena),
  };
}

export function contrasenaValida(contrasena: string): boolean {
  return Object.values(reglasContrasena(contrasena)).every(Boolean);
}

export function validarRegistro(d: DatosRegistro): ErroresRegistro {
  const errores: ErroresRegistro = {};

  const nombre = normalizarNombre(d.nombre);
  if (!nombre) errores.nombre = 'Escribe tu nombre.';
  else if (nombre.length < 2) errores.nombre = 'El nombre es demasiado corto.';
  else if (nombre.length > 60) errores.nombre = 'Usa máximo 60 caracteres.';
  else if (!REGEX_NOMBRE.test(nombre)) errores.nombre = 'Usa solo letras y espacios.';

  const correo = normalizarCorreo(d.correo);
  if (!correo) errores.correo = 'Escribe tu correo electrónico.';
  else if (correo.length > 100 || !REGEX_CORREO.test(correo)) {
    errores.correo = 'Ese correo no parece válido. Ejemplo: nombre@correo.com';
  }

  if (!d.contrasena) errores.contrasena = 'Crea una contraseña.';
  else if (!contrasenaValida(d.contrasena)) {
    errores.contrasena = 'La contraseña no cumple todos los requisitos.';
  }

  if (!d.confirmacion) errores.confirmacion = 'Repite tu contraseña.';
  else if (d.confirmacion !== d.contrasena) errores.confirmacion = 'Las contraseñas no coinciden.';

  if (!d.aceptaAviso) errores.aceptaAviso = 'Para crear tu cuenta debes leer y aceptar el aviso de privacidad.';

  return errores;
}

export function validarLogin(correo: string, contrasena: string): ErroresLogin {
  const errores: ErroresLogin = {};
  const c = normalizarCorreo(correo);
  if (!c) errores.correo = 'Escribe tu correo electrónico.';
  else if (!REGEX_CORREO.test(c)) errores.correo = 'Ese correo no parece válido.';
  if (!contrasena) errores.contrasena = 'Escribe tu contraseña.';
  return errores;
}