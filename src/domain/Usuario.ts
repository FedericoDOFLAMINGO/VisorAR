/** Consentimiento que el usuario da al registrarse (LFPDPPP). */
export interface Consentimiento {
  /** Versión del aviso de privacidad que la persona leyó y aceptó. */
  versionAviso: string;
  /** Fecha y hora (ISO 8601) en que aceptó. */
  aceptadoEn: string;
  /** Finalidades secundarias (opcionales): estadísticas anónimas de uso. */
  finalidadesSecundarias: boolean;
}

export type Proveedor = 'correo' | 'google';

/** Usuario guardado en modo local (SQLite / localStorage). */
export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  /** Hash con sal; la contraseña original nunca se guarda. */
  passwordHash: string;
  consentimiento: Consentimiento;
  creadoEn: string;
}

/**
 * Lo que la interfaz puede ver de un usuario: nunca incluye contraseña ni hash.
 * consentimiento es null cuando la persona entró con Google y todavía no acepta el aviso.
 */
export interface UsuarioPublico {
  id: string;
  nombre: string;
  correo: string;
  consentimiento: Consentimiento | null;
  creadoEn: string;
  proveedor: Proveedor;
}

export function aPublico(u: Usuario): UsuarioPublico {
  return {
    id: u.id,
    nombre: u.nombre,
    correo: u.correo,
    consentimiento: u.consentimiento,
    creadoEn: u.creadoEn,
    proveedor: 'correo',
  };
}

/** true si la persona no ha aceptado el aviso o aceptó una versión anterior. */
export function necesitaConsentimiento(u: UsuarioPublico, versionVigente: string): boolean {
  return !u.consentimiento || u.consentimiento.versionAviso !== versionVigente;
}
