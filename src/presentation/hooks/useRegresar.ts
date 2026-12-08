import { useIonRouter } from '@ionic/react';
import { useNavigate } from 'react-router-dom';

/** Regresa a la pantalla anterior; si no hay historial, va a la ruta indicada. */
export function useRegresar() {
  const router = useIonRouter();
  const navigate = useNavigate();
  return (respaldo: string) => {
    if (router.canGoBack()) router.goBack();
    else navigate(respaldo, { replace: true });
  };
}
