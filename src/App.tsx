import type { ReactElement } from 'react';
import { IonApp, IonRouterOutlet, IonSpinner } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route } from 'react-router-dom';
import { VERSION_AVISO } from './domain/aviso';
import { necesitaConsentimiento } from './domain/Usuario';
import { useAuthContext } from './presentation/context/AuthContext';
import CajaForm from './presentation/pages/CajaForm';
import Consentimiento from './presentation/pages/Consentimiento';
import EspacioDetalle from './presentation/pages/EspacioDetalle';
import EspacioForm from './presentation/pages/EspacioForm';
import Espacios from './presentation/pages/Espacios';
import Home from './presentation/pages/Home';
import Login from './presentation/pages/Login';
import MedicionForm from './presentation/pages/MedicionForm';
import Mediciones from './presentation/pages/Mediciones';
import Privacidad from './presentation/pages/Privacidad';
import Recuperar from './presentation/pages/Recuperar';
import Registro from './presentation/pages/Registro';

/** Solo deja pasar con sesión y con el aviso vigente aceptado. */
function Privada({ children }: { children: ReactElement }) {
  const { usuario } = useAuthContext();
  if (!usuario) return <Navigate to="/login" replace />;
  if (necesitaConsentimiento(usuario, VERSION_AVISO)) return <Navigate to="/consentimiento" replace />;
  return children;
}

export default function App() {
  const { cargando } = useAuthContext();

  return (
    <IonApp>
      {cargando ? (
        <div className="cargando"><IonSpinner name="crescent" /></div>
      ) : (
        <IonReactRouter>
          <IonRouterOutlet>
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />
            <Route path="/recuperar" element={<Recuperar />} />
            <Route path="/consentimiento" element={<Consentimiento />} />

            <Route path="/home" element={<Privada><Home /></Privada>} />
            <Route path="/mediciones" element={<Privada><Mediciones /></Privada>} />
            <Route path="/mediciones/nueva" element={<Privada><MedicionForm /></Privada>} />
            <Route path="/mediciones/:id" element={<Privada><MedicionForm /></Privada>} />
            <Route path="/espacios" element={<Privada><Espacios /></Privada>} />
            <Route path="/espacios/nuevo" element={<Privada><EspacioForm /></Privada>} />
            <Route path="/espacios/:id" element={<Privada><EspacioDetalle /></Privada>} />
            <Route path="/espacios/:id/editar" element={<Privada><EspacioForm /></Privada>} />
            <Route path="/espacios/:id/cajas/nueva" element={<Privada><CajaForm /></Privada>} />
            <Route path="/espacios/:id/cajas/:cajaId" element={<Privada><CajaForm /></Privada>} />
            <Route path="/privacidad" element={<Privada><Privacidad /></Privada>} />

            <Route path="/" element={<Navigate to="/login" replace />} />
          </IonRouterOutlet>
        </IonReactRouter>
      )}
    </IonApp>
  );
}
