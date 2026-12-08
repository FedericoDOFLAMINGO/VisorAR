import { useEffect, useState } from 'react';
import { useIonToast } from '@ionic/react';
import { useAuthContext } from '../context/AuthContext';

/** Abre la medición con ARCore y regresa la distancia en cm (o null si se canceló o falló). */
export function useMedirAR() {
  const { servicios } = useAuthContext();
  const [mostrarToast] = useIonToast();
  const [estado, setEstado] = useState<{ disponible: boolean; mensaje: string } | null>(null);
  const [midiendo, setMidiendo] = useState(false);

  useEffect(() => {
    let vivo = true;
    servicios.medidorAR.disponible().then((e) => vivo && setEstado(e));
    return () => {
      vivo = false;
    };
  }, [servicios]);

  const medir = async (): Promise<number | null> => {
    setMidiendo(true);
    try {
      const r = await servicios.medidorAR.medir();
      if (r.ok) {
        servicios.analitica.evento('medicion_ar');
        return r.distanciaCm;
      }
      if (r.motivo !== 'cancelado') {
        await mostrarToast({ message: r.mensaje ?? 'No se pudo medir. Inténtalo de nuevo.', duration: 3500, position: 'bottom' });
      }
      return null;
    } finally {
      setMidiendo(false);
    }
  };

  return { disponible: estado?.disponible ?? false, mensaje: estado?.mensaje ?? '', medir, midiendo };
}
