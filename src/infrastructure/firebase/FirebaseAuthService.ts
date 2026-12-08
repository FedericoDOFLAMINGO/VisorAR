import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { FirebaseError } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, setDoc, updateDoc, type Firestore } from 'firebase/firestore';
import {
  MENSAJE_CREDENCIALES,
  validarRegistroCompleto,
  type ResultadoAccion,
  type ResultadoLogin,
  type ResultadoRegistro,
  type ServicioAuth,
} from '../../application/AuthService';
import type { Consentimiento, Proveedor, UsuarioPublico } from '../../domain/Usuario';
import { VERSION_AVISO } from '../../domain/aviso';
import type { VerificadorFiltraciones } from '../../domain/puertos';
import { normalizarCorreo, normalizarNombre, validarLogin, type DatosRegistro } from '../../domain/validaciones';
import { escribir, obtenerApp } from './config';

/** Documento users/{uid} en Firestore. Nunca lleva la contraseña. */
interface PerfilFirestore {
  nombre: string;
  correo: string;
  proveedor: Proveedor;
  consentimiento: Consentimiento | null;
  creadoEn: string;
}

/** Firebase pide haber entrado hace poco para borrar una cuenta. */
const MINUTOS_LOGIN_RECIENTE = 5;

const codigo = (e: unknown) => (e instanceof FirebaseError ? e.code : '');

function mensajeError(e: unknown): string {
  switch (codigo(e)) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return MENSAJE_CREDENCIALES;
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera unos minutos y vuelve a intentar.';
    case 'auth/network-request-failed':
      return 'No hay conexión a internet. Revisa tu señal e intenta de nuevo.';
    case 'auth/user-disabled':
      return 'Esta cuenta está desactivada.';
    default:
      return 'Algo salió mal. Inténtalo de nuevo.';
  }
}

/**
 * Servicio en la nube: Firebase Authentication (correo y Google) + perfil en Cloud Firestore.
 * Firebase guarda la contraseña con su propio hash en el servidor; el celular no guarda nada de ella.
 */
export class FirebaseAuthService implements ServicioAuth {
  readonly modo = 'nube' as const;
  readonly permiteGoogle = true;
  private readonly auth: Auth;
  private readonly nativo = Capacitor.isNativePlatform();

  constructor(
    private readonly db: Firestore,
    private readonly filtraciones: VerificadorFiltraciones,
    private readonly borrarDatos: (uid: string) => Promise<void>,
  ) {
    // En el celular no se carga el resolver de ventanas emergentes: Google se abre con el plugin nativo.
    this.auth = initializeAuth(obtenerApp(), {
      persistence: indexedDBLocalPersistence,
      ...(this.nativo ? {} : { popupRedirectResolver: browserPopupRedirectResolver }),
    });
    this.auth.languageCode = 'es';
  }

  private perfilRef(uid: string) {
    return doc(this.db, 'users', uid);
  }

  private proveedorDe(u: User): Proveedor {
    return u.providerData.some((p) => p.providerId === 'google.com') ? 'google' : 'correo';
  }

  private async cargarPerfil(u: User): Promise<UsuarioPublico> {
    const snap = await getDoc(this.perfilRef(u.uid));
    if (snap.exists()) {
      const p = snap.data() as PerfilFirestore;
      return { id: u.uid, nombre: p.nombre, correo: p.correo, consentimiento: p.consentimiento ?? null, creadoEn: p.creadoEn, proveedor: p.proveedor };
    }
    // Aún no tiene perfil (por ejemplo, primera vez con Google): debe aceptar el aviso antes de crearlo.
    return {
      id: u.uid,
      nombre: u.displayName ?? (u.email ?? '').split('@')[0],
      correo: u.email ?? '',
      consentimiento: null,
      creadoEn: new Date(u.metadata.creationTime ?? Date.now()).toISOString(),
      proveedor: this.proveedorDe(u),
    };
  }

  async registrar(datos: DatosRegistro): Promise<ResultadoRegistro> {
    const errores = await validarRegistroCompleto(datos, this.filtraciones);
    if (Object.keys(errores).length > 0) return { ok: false, errores };

    const correo = normalizarCorreo(datos.correo);
    const nombre = normalizarNombre(datos.nombre);
    let cred;
    try {
      cred = await createUserWithEmailAndPassword(this.auth, correo, datos.contrasena);
    } catch (e) {
      if (codigo(e) === 'auth/email-already-in-use') {
        return { ok: false, errores: { correo: 'Ya existe una cuenta con este correo.' } };
      }
      if (codigo(e) === 'auth/weak-password' || codigo(e) === 'auth/password-does-not-meet-requirements') {
        return { ok: false, errores: { contrasena: 'La contraseña no cumple todos los requisitos.' } };
      }
      throw e;
    }

    const momento = new Date().toISOString();
    const perfil: PerfilFirestore = {
      nombre,
      correo,
      proveedor: 'correo',
      consentimiento: { versionAviso: VERSION_AVISO, aceptadoEn: momento, finalidadesSecundarias: datos.finalidadesSecundarias },
      creadoEn: momento,
    };
    await updateProfile(cred.user, { displayName: nombre });
    await setDoc(this.perfilRef(cred.user.uid), perfil);
    await sendEmailVerification(cred.user).catch(() => undefined);
    // Firebase deja la sesión abierta al registrar; se cierra para que entre desde el login, como antes.
    await signOut(this.auth);
    return { ok: true, usuario: { id: cred.user.uid, ...perfil } };
  }

  async iniciarSesion(correo: string, contrasena: string): Promise<ResultadoLogin> {
    const errores = validarLogin(correo, contrasena);
    if (Object.keys(errores).length > 0) return { ok: false, errores };
    try {
      const cred = await signInWithEmailAndPassword(this.auth, normalizarCorreo(correo), contrasena);
      return { ok: true, usuario: await this.cargarPerfil(cred.user) };
    } catch (e) {
      return { ok: false, errores: {}, mensaje: mensajeError(e) };
    }
  }

  /** API de terceros: Google Sign-In (OAuth 2.0) a través de Firebase Authentication. */
  async iniciarConGoogle(): Promise<ResultadoLogin> {
    try {
      let user: User;
      if (this.nativo) {
        // Android: el plugin abre el selector de cuentas nativo y regresa el idToken de Google.
        const r = await FirebaseAuthentication.signInWithGoogle();
        const idToken = r.credential?.idToken;
        if (!idToken) return { ok: false, errores: {}, mensaje: 'Google no regresó la credencial.' };
        user = (await signInWithCredential(this.auth, GoogleAuthProvider.credential(idToken))).user;
      } else {
        user = (await signInWithPopup(this.auth, new GoogleAuthProvider())).user;
      }
      return { ok: true, usuario: await this.cargarPerfil(user) };
    } catch (e) {
      const c = codigo(e);
      const texto = String((e as { message?: string }).message ?? '').toLowerCase();
      if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' || texto.includes('cancel')) {
        return { ok: false, errores: {}, mensaje: 'Se canceló el inicio con Google.' };
      }
      return { ok: false, errores: {}, mensaje: mensajeError(e) };
    }
  }

  async restablecerContrasena(correoEntrada: string): Promise<ResultadoAccion> {
    const { correo: error } = validarLogin(correoEntrada, 'x');
    if (error) return { ok: false, mensaje: error };
    try {
      await sendPasswordResetEmail(this.auth, normalizarCorreo(correoEntrada));
    } catch (e) {
      if (codigo(e) === 'auth/network-request-failed' || codigo(e) === 'auth/too-many-requests') {
        return { ok: false, mensaje: mensajeError(e) };
      }
      // Cualquier otro caso (correo que no existe) responde igual, para no delatar qué cuentas existen.
    }
    return { ok: true, mensaje: 'Si el correo tiene cuenta, te llegará un enlace para crear una contraseña nueva. Revisa también tu carpeta de spam.' };
  }

  async usuarioActual(): Promise<UsuarioPublico | null> {
    await this.auth.authStateReady();
    const u = this.auth.currentUser;
    return u ? this.cargarPerfil(u) : null;
  }

  async cerrarSesion(): Promise<void> {
    await signOut(this.auth);
    if (this.nativo) await FirebaseAuthentication.signOut().catch(() => undefined);
  }

  async aceptarAviso(id: string, finalidadesSecundarias: boolean): Promise<UsuarioPublico | null> {
    const u = this.auth.currentUser;
    if (!u || u.uid !== id) return null;
    const actual = await this.cargarPerfil(u);
    const perfil: PerfilFirestore = {
      nombre: normalizarNombre(actual.nombre).slice(0, 60) || 'Usuario',
      correo: actual.correo,
      proveedor: actual.proveedor,
      consentimiento: { versionAviso: VERSION_AVISO, aceptadoEn: new Date().toISOString(), finalidadesSecundarias },
      creadoEn: actual.creadoEn,
    };
    await escribir(setDoc(this.perfilRef(id), perfil));
    return { id, ...perfil };
  }

  async actualizarFinalidadesSecundarias(id: string, activo: boolean): Promise<UsuarioPublico | null> {
    const u = this.auth.currentUser;
    if (!u || u.uid !== id) return null;
    await escribir(updateDoc(this.perfilRef(id), { 'consentimiento.finalidadesSecundarias': activo }));
    const actual = await this.cargarPerfil(u);
    return actual.consentimiento
      ? { ...actual, consentimiento: { ...actual.consentimiento, finalidadesSecundarias: activo } }
      : actual;
  }

  async eliminarCuenta(id: string): Promise<ResultadoAccion> {
    const u = this.auth.currentUser;
    if (!u || u.uid !== id) return { ok: false, mensaje: 'Vuelve a iniciar sesión.' };

    // Se revisa antes de borrar nada, para no dejar la cuenta sin datos pero sin borrar.
    const ultimoLogin = Date.parse(u.metadata.lastSignInTime ?? '');
    if (!ultimoLogin || Date.now() - ultimoLogin > MINUTOS_LOGIN_RECIENTE * 60_000) {
      return { ok: false, mensaje: 'Por seguridad, cierra sesión, vuelve a entrar y entonces elimina tu cuenta.' };
    }

    try {
      await this.borrarDatos(id); // mediciones y espacios
      await deleteDoc(this.perfilRef(id));
      await deleteUser(u);
      if (this.nativo) await FirebaseAuthentication.signOut().catch(() => undefined);
      return { ok: true };
    } catch (e) {
      if (codigo(e) === 'auth/requires-recent-login') {
        return { ok: false, mensaje: 'Por seguridad, cierra sesión, vuelve a entrar y entonces elimina tu cuenta.' };
      }
      return { ok: false, mensaje: mensajeError(e) };
    }
  }
}
