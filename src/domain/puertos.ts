import type { Consentimiento, Usuario } from './Usuario';
import type { Medicion } from './medicion';
import type { Espacio } from './espacio';

/** Acceso a los usuarios guardados en modo local. La app no sabe si hay SQLite o localStorage detrás. */
export interface UsuarioRepository {
  buscarPorCorreo(correo: string): Promise<Usuario | null>;
  buscarPorId(id: string): Promise<Usuario | null>;
  guardar(usuario: Usuario): Promise<void>;
  actualizarConsentimiento(id: string, consentimiento: Consentimiento): Promise<void>;
  eliminar(id: string): Promise<void>;
}

/** Guarda quién tiene la sesión abierta, para no pedir login en cada apertura. */
export interface SesionRepository {
  obtenerUsuarioId(): Promise<string | null>;
  guardar(usuarioId: string): Promise<void>;
  limpiar(): Promise<void>;
}

export interface PasswordHasher {
  hash(contrasena: string): Promise<string>;
  verificar(contrasena: string, almacenado: string): Promise<boolean>;
}

/** Catálogo de un usuario. Cada usuario solo ve lo suyo (en Firestore lo aseguran las reglas). */
export interface CatalogoRepository<T extends { id: string }> {
  listar(uid: string): Promise<T[]>;
  obtener(uid: string, id: string): Promise<T | null>;
  guardar(uid: string, item: T): Promise<void>;
  eliminar(uid: string, id: string): Promise<void>;
  eliminarTodo(uid: string): Promise<void>;
}

export type MedicionRepository = CatalogoRepository<Medicion>;
export type EspacioRepository = CatalogoRepository<Espacio>;

/** API de terceros: Pwned Passwords. Regresa cuántas veces apareció la contraseña, o null si no se pudo revisar. */
export interface VerificadorFiltraciones {
  vecesFiltrada(contrasena: string): Promise<number | null>;
}

/** Firebase Analytics, solo con consentimiento. Los eventos no llevan datos personales. */
export interface Analitica {
  activar(activo: boolean): void;
  evento(nombre: string, parametros?: Record<string, string | number>): void;
}

export type ResultadoAR =
  | { ok: true; distanciaCm: number }
  | { ok: false; motivo: 'cancelado' | 'no-compatible' | 'sin-permiso' | 'error'; mensaje?: string };

/** API de terceros: Google ARCore, a través del plugin nativo ArMedidor. */
export interface MedidorAR {
  disponible(): Promise<{ disponible: boolean; mensaje: string }>;
  medir(): Promise<ResultadoAR>;
}
