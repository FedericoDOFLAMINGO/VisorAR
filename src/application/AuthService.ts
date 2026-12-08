import { aPublico, type Consentimiento, type Usuario, type UsuarioPublico } from '../domain/Usuario';
import { VERSION_AVISO } from '../domain/aviso';
import type { PasswordHasher, SesionRepository, UsuarioRepository, VerificadorFiltraciones } from '../domain/puertos';
import {
  normalizarCorreo,
  normalizarNombre,
  validarLogin,
  validarRegistro,
  type DatosRegistro,
  type ErroresLogin,
  type ErroresRegistro,
} from '../domain/validaciones';

export type ResultadoRegistro =
  | { ok: true; usuario: UsuarioPublico }
  | { ok: false; errores: ErroresRegistro };

export type ResultadoLogin =
  | { ok: true; usuario: UsuarioPublico }
  | { ok: false; errores: ErroresLogin; mensaje?: string };

export type ResultadoAccion = { ok: true; mensaje?: string } | { ok: false; mensaje: string };

export const MENSAJE_CREDENCIALES = 'Correo o contraseña incorrectos.';

/**
 * Lo que la interfaz necesita de la autenticación.
 * Hay dos implementaciones: AuthService (local, sin internet) y FirebaseAuthService (nube).
 */
export interface ServicioAuth {
  readonly modo: 'local' | 'nube';
  readonly permiteGoogle: boolean;
  registrar(datos: DatosRegistro): Promise<ResultadoRegistro>;
  iniciarSesion(correo: string, contrasena: string): Promise<ResultadoLogin>;
  iniciarConGoogle(): Promise<ResultadoLogin>;
  restablecerContrasena(correo: string): Promise<ResultadoAccion>;
  usuarioActual(): Promise<UsuarioPublico | null>;
  cerrarSesion(): Promise<void>;
  /** Guarda la aceptación del aviso vigente (primera vez con Google o cuando cambia la versión). */
  aceptarAviso(id: string, finalidadesSecundarias: boolean): Promise<UsuarioPublico | null>;
  actualizarFinalidadesSecundarias(id: string, activo: boolean): Promise<UsuarioPublico | null>;
  eliminarCuenta(id: string): Promise<ResultadoAccion>;
}

/** Valida el formulario y además revisa en Pwned Passwords que la contraseña no esté filtrada. */
export async function validarRegistroCompleto(
  datos: DatosRegistro,
  filtraciones?: VerificadorFiltraciones,
): Promise<ErroresRegistro> {
  const errores = validarRegistro(datos);
  if (Object.keys(errores).length > 0 || !filtraciones) return errores;
  const veces = await filtraciones.vecesFiltrada(datos.contrasena);
  if (veces && veces > 0) {
    return {
      contrasena: `Esta contraseña apareció ${veces.toLocaleString('es-MX')} veces en filtraciones de datos. Elige otra.`,
    };
  }
  return errores;
}

/** Modo local: los usuarios se guardan en el celular (SQLite) o en el navegador (localStorage). */
export class AuthService implements ServicioAuth {
  readonly modo = 'local' as const;
  readonly permiteGoogle = false;

  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly sesion: SesionRepository,
    private readonly hasher: PasswordHasher,
    private readonly ahora: () => Date = () => new Date(),
    private readonly nuevoId: () => string = () => crypto.randomUUID(),
    private readonly filtraciones?: VerificadorFiltraciones,
    private readonly borrarDatos: (id: string) => Promise<void> = async () => {},
  ) {}

  async registrar(datos: DatosRegistro): Promise<ResultadoRegistro> {
    const errores = await validarRegistroCompleto(datos, this.filtraciones);
    if (Object.keys(errores).length > 0) return { ok: false, errores };

    const correo = normalizarCorreo(datos.correo);
    if (await this.usuarios.buscarPorCorreo(correo)) {
      return { ok: false, errores: { correo: 'Ya existe una cuenta con este correo.' } };
    }

    const momento = this.ahora().toISOString();
    const usuario: Usuario = {
      id: this.nuevoId(),
      nombre: normalizarNombre(datos.nombre),
      correo,
      passwordHash: await this.hasher.hash(datos.contrasena),
      consentimiento: {
        versionAviso: VERSION_AVISO,
        aceptadoEn: momento,
        finalidadesSecundarias: datos.finalidadesSecundarias,
      },
      creadoEn: momento,
    };
    await this.usuarios.guardar(usuario);
    return { ok: true, usuario: aPublico(usuario) };
  }

  async iniciarSesion(correoEntrada: string, contrasena: string): Promise<ResultadoLogin> {
    const errores = validarLogin(correoEntrada, contrasena);
    if (Object.keys(errores).length > 0) return { ok: false, errores };

    const usuario = await this.usuarios.buscarPorCorreo(normalizarCorreo(correoEntrada));
    if (!usuario) {
      // Se hace el mismo trabajo que con un usuario real para no delatar qué correos existen.
      await this.hasher.hash(contrasena);
      return { ok: false, errores: {}, mensaje: MENSAJE_CREDENCIALES };
    }
    if (!(await this.hasher.verificar(contrasena, usuario.passwordHash))) {
      return { ok: false, errores: {}, mensaje: MENSAJE_CREDENCIALES };
    }

    await this.sesion.guardar(usuario.id);
    return { ok: true, usuario: aPublico(usuario) };
  }

  async iniciarConGoogle(): Promise<ResultadoLogin> {
    return { ok: false, errores: {}, mensaje: 'Entrar con Google necesita la conexión con Firebase.' };
  }

  async restablecerContrasena(): Promise<ResultadoAccion> {
    return { ok: false, mensaje: 'Recuperar la contraseña necesita la conexión con Firebase.' };
  }

  async usuarioActual(): Promise<UsuarioPublico | null> {
    const id = await this.sesion.obtenerUsuarioId();
    if (!id) return null;
    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario) {
      await this.sesion.limpiar();
      return null;
    }
    return aPublico(usuario);
  }

  async cerrarSesion(): Promise<void> {
    await this.sesion.limpiar();
  }

  async aceptarAviso(id: string, finalidadesSecundarias: boolean): Promise<UsuarioPublico | null> {
    return this.cambiarConsentimiento(id, () => ({
      versionAviso: VERSION_AVISO,
      aceptadoEn: this.ahora().toISOString(),
      finalidadesSecundarias,
    }));
  }

  /** Permite activar o retirar la finalidad opcional sin tocar el resto del consentimiento. */
  async actualizarFinalidadesSecundarias(id: string, activo: boolean): Promise<UsuarioPublico | null> {
    return this.cambiarConsentimiento(id, (actual) => ({ ...actual, finalidadesSecundarias: activo }));
  }

  /** Derecho de cancelación: borra la cuenta, sus mediciones y espacios, y cierra la sesión. */
  async eliminarCuenta(id: string): Promise<ResultadoAccion> {
    await this.borrarDatos(id);
    await this.usuarios.eliminar(id);
    await this.sesion.limpiar();
    return { ok: true };
  }

  private async cambiarConsentimiento(
    id: string,
    cambio: (actual: Consentimiento) => Consentimiento,
  ): Promise<UsuarioPublico | null> {
    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario) return null;
    const consentimiento = cambio(usuario.consentimiento);
    await this.usuarios.actualizarConsentimiento(id, consentimiento);
    return aPublico({ ...usuario, consentimiento });
  }
}
