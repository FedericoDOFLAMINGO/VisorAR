import { useMemo, useState } from 'react';
import { useAuthContext } from '../context/AuthContext';
import { validarRegistro, type CampoRegistro, type DatosRegistro, type ErroresRegistro } from '../../domain/validaciones';
import type { UsuarioPublico } from '../../domain/Usuario';

const VACIO: DatosRegistro = {
  nombre: '',
  correo: '',
  contrasena: '',
  confirmacion: '',
  aceptaAviso: false,
  finalidadesSecundarias: false,
};

/** Modelo de vista (MVVM) de la pantalla de registro. */
export function useRegistro() {
  const { auth } = useAuthContext();
  const [datos, setDatos] = useState<DatosRegistro>(VACIO);
  const [tocados, setTocados] = useState<Partial<Record<CampoRegistro, boolean>>>({});
  const [erroresServicio, setErroresServicio] = useState<ErroresRegistro>({});
  const [enviando, setEnviando] = useState(false);
  const [falloInesperado, setFalloInesperado] = useState(false);

  const erroresLocales = useMemo(() => validarRegistro(datos), [datos]);

  /** Muestra el error de un campo solo después de que la persona lo tocó. */
  const errorDe = (campo: CampoRegistro): string | undefined =>
    tocados[campo] ? (erroresServicio[campo] ?? erroresLocales[campo]) : undefined;

  const cambiar = <K extends keyof DatosRegistro>(campo: K, valor: DatosRegistro[K]) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErroresServicio((e) => ({ ...e, [campo]: undefined }));
    setFalloInesperado(false);
  };

  const tocar = (campo: CampoRegistro) => setTocados((t) => ({ ...t, [campo]: true }));

  const enviar = async (): Promise<UsuarioPublico | null> => {
    setTocados({ nombre: true, correo: true, contrasena: true, confirmacion: true, aceptaAviso: true });
    if (Object.keys(erroresLocales).length > 0) return null;
    setEnviando(true);
    try {
      const r = await auth.registrar(datos);
      if (!r.ok) {
        setErroresServicio(r.errores);
        return null;
      }
      return r.usuario;
    } catch {
      setFalloInesperado(true);
      return null;
    } finally {
      setEnviando(false);
    }
  };

  return { datos, cambiar, tocar, errorDe, enviar, enviando, falloInesperado };
}