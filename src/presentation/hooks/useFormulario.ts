import { useMemo, useState } from 'react';

/**
 * Modelo de vista genérico para formularios de catálogo (MVVM).
 * Muestra el error de un campo solo después de tocarlo o de intentar guardar.
 */
export function useFormulario<D extends object, C extends string>(
  inicial: D,
  validar: (d: D) => Partial<Record<C, string>>,
) {
  const [datos, setDatos] = useState<D>(inicial);
  const [tocados, setTocados] = useState<Partial<Record<C, boolean>>>({});
  const [erroresServicio, setErroresServicio] = useState<Partial<Record<C, string>>>({});
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const erroresLocales = useMemo(() => validar(datos), [datos, validar]);

  const errorDe = (campo: C): string | undefined =>
    tocados[campo] || intentoGuardar ? (erroresServicio[campo] ?? erroresLocales[campo]) : undefined;

  const cambiar = <K extends keyof D>(campo: K, valor: D[K]) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErroresServicio((e) => ({ ...e, [campo]: undefined }));
  };

  const tocar = (campo: C) => setTocados((t) => ({ ...t, [campo]: true }));

  /** Valida y, si todo está bien, ejecuta la acción de guardar. Regresa true si se guardó. */
  const enviar = async (
    accion: (d: D) => Promise<{ ok: true } | { ok: false; errores: Partial<Record<C, string>> }>,
  ): Promise<boolean> => {
    setIntentoGuardar(true);
    if (Object.keys(erroresLocales).length > 0) return false;
    setGuardando(true);
    try {
      const r = await accion(datos);
      if (!r.ok) setErroresServicio(r.errores);
      return r.ok;
    } finally {
      setGuardando(false);
    }
  };

  return { datos, setDatos, cambiar, tocar, errorDe, enviar, guardando };
}
