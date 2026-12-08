import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ServicioAuth } from '../../application/AuthService';
import type { UsuarioPublico } from '../../domain/Usuario';
import type { Servicios } from '../../infrastructure/composicion';

interface AuthContextValue {
  auth: ServicioAuth;
  servicios: Servicios;
  usuario: UsuarioPublico | null;
  /** true mientras se revisa si ya había una sesión abierta al arrancar. */
  cargando: boolean;
  setUsuario: (u: UsuarioPublico | null) => void;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Entrega los servicios a los hooks y páginas (inyección de dependencias con React Context). */
export function AuthProvider({ servicios, children }: { servicios: Servicios; children: ReactNode }) {
  const { auth, analitica } = servicios;
  const [usuario, setUsuario] = useState<UsuarioPublico | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    auth
      .usuarioActual()
      .then((u) => vivo && setUsuario(u))
      .catch(() => vivo && setUsuario(null))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [auth]);

  // Analytics solo se enciende si la persona dio permiso para la finalidad opcional.
  useEffect(() => {
    analitica.activar(Boolean(usuario?.consentimiento?.finalidadesSecundarias));
  }, [analitica, usuario]);

  const cerrarSesion = useCallback(async () => {
    await auth.cerrarSesion();
    setUsuario(null);
  }, [auth]);

  const value = useMemo(
    () => ({ auth, servicios, usuario, cargando, setUsuario, cerrarSesion }),
    [auth, servicios, usuario, cargando, cerrarSesion],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext debe usarse dentro de <AuthProvider>');
  return ctx;
}

/** Atajo para páginas que ya pasaron por RutaPrivada: el usuario siempre existe. */
export function useSesion() {
  const ctx = useAuthContext();
  if (!ctx.usuario) throw new Error('useSesion requiere un usuario con sesión');
  return { ...ctx, usuario: ctx.usuario, uid: ctx.usuario.id };
}
