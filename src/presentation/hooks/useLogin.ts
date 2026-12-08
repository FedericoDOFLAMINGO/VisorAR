import { useEffect, useState } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { validarLogin, type CampoLogin, type ErroresLogin } from '../../domain/validaciones';

/** Modelo de vista (MVVM) de la pantalla de login. */
export function useLogin(correoInicial = '') {
  const { auth, setUsuario } = useAuthContext();
  const [correo, setCorreo] = useState(correoInicial);
  const [contrasena, setContrasena] = useState('');
  const [errores, setErrores] = useState<ErroresLogin>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Ionic reutiliza la pantalla de login, así que el correo que llega del registro se aplica al cambiar.
  useEffect(() => {
    if (correoInicial) setCorreo(correoInicial);
  }, [correoInicial]);

  const limpiar = (campo?: CampoLogin) => {
    setMensaje(null);
    if (campo) setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const enviar = async (): Promise<boolean> => {
    const locales = validarLogin(correo, contrasena);
    setErrores(locales);
    setMensaje(null);
    if (Object.keys(locales).length > 0) return false;
    setEnviando(true);
    try {
      const r = await auth.iniciarSesion(correo, contrasena);
      if (!r.ok) {
        setErrores(r.errores);
        setMensaje(r.mensaje ?? null);
        return false;
      }
      setUsuario(r.usuario);
      return true;
    } catch {
      setMensaje('Algo salió mal al iniciar sesión. Inténtalo de nuevo.');
      return false;
    } finally {
      setEnviando(false);
    }
  };

  /** API de terceros: Google Sign-In. */
  const entrarConGoogle = async (): Promise<boolean> => {
    setErrores({});
    setMensaje(null);
    setEnviando(true);
    try {
      const r = await auth.iniciarConGoogle();
      if (!r.ok) {
        setMensaje(r.mensaje ?? null);
        return false;
      }
      setUsuario(r.usuario);
      return true;
    } catch {
      setMensaje('Algo salió mal al entrar con Google. Inténtalo de nuevo.');
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return {
    correo,
    contrasena,
    errores,
    mensaje,
    enviando,
    cambiarCorreo: (v: string) => { setCorreo(v); limpiar('correo'); },
    cambiarContrasena: (v: string) => { setContrasena(v); limpiar('contrasena'); },
    enviar,
    entrarConGoogle,
  };
}