import { useCallback, useState } from 'react';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar, useIonViewWillEnter } from '@ionic/react';
import {
  chevronForward, cloudDoneOutline, cubeOutline, logOutOutline, phonePortraitOutline, resizeOutline, scanOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { useSesion } from '../context/AuthContext';
import { useMedirAR } from '../hooks/useMedirAR';

export default function Home() {
  const navigate = useNavigate();
  const { servicios, usuario, uid, cerrarSesion, auth } = useSesion();
  const ar = useMedirAR();
  const [conteo, setConteo] = useState<{ mediciones: number; espacios: number } | null>(null);

  const cargar = useCallback(async () => {
    try {
      const [m, e] = await Promise.all([servicios.mediciones.listar(uid), servicios.espacios.listar(uid)]);
      setConteo({ mediciones: m.length, espacios: e.length });
    } catch {
      setConteo(null);
    }
  }, [servicios, uid]);

  useIonViewWillEnter(() => {
    void cargar();
  }, [cargar]);

  const salir = async () => {
    await cerrarSesion();
    navigate('/login', { replace: true });
  };

  const medir = async () => {
    const cm = await ar.medir();
    if (cm !== null) navigate(`/mediciones/nueva?cm=${cm}&origen=ar`);
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>VisorAR</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={salir} aria-label="Cerrar sesión">
              <IonIcon slot="icon-only" icon={logOutOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="pantalla pantalla--home">
          <section className="saludo">
            <p className="saludo__chico">Sesión iniciada</p>
            <h1>Hola, {usuario.nombre.split(' ')[0]}</h1>
            <p className="saludo__correo">{usuario.correo}</p>
            <p className={`modo ${auth.modo === 'nube' ? 'modo--nube' : ''}`}>
              <IonIcon icon={auth.modo === 'nube' ? cloudDoneOutline : phonePortraitOutline} aria-hidden="true" />
              {auth.modo === 'nube' ? 'Tus datos se guardan en la nube (Firebase)' : 'Modo local: datos solo en este dispositivo'}
            </p>
          </section>

          <section className="tarjeta tarjeta--plana tarjeta--medir">
            <IonIcon icon={scanOutline} aria-hidden="true" />
            <div>
              <h2>Medir con realidad aumentada</h2>
              <p>{ar.disponible ? 'Apunta la cámara al piso, toca dos puntos y listo.' : ar.mensaje || 'Revisando ARCore…'}</p>
              {ar.disponible ? (
                <IonButton onClick={medir} disabled={ar.midiendo}>Empezar a medir</IonButton>
              ) : (
                <IonButton fill="outline" onClick={() => navigate('/mediciones/nueva')}>Capturar a mano</IonButton>
              )}
            </div>
          </section>

          <nav className="menu">
            <button type="button" className="menu__item" onClick={() => navigate('/mediciones')}>
              <IonIcon icon={resizeOutline} aria-hidden="true" />
              <span><strong>Mis mediciones</strong><small>{conteo ? `${conteo.mediciones} guardadas` : 'Distancias medidas'}</small></span>
              <IonIcon icon={chevronForward} aria-hidden="true" className="menu__flecha" />
            </button>
            <button type="button" className="menu__item" onClick={() => navigate('/espacios')}>
              <IonIcon icon={cubeOutline} aria-hidden="true" />
              <span><strong>Mis espacios</strong><small>{conteo ? `${conteo.espacios} registrados` : '¿Cabe o no cabe?'}</small></span>
              <IonIcon icon={chevronForward} aria-hidden="true" className="menu__flecha" />
            </button>
            <button type="button" className="menu__item" onClick={() => navigate('/privacidad')}>
              <IonIcon icon={shieldCheckmarkOutline} aria-hidden="true" />
              <span><strong>Mi privacidad</strong><small>Aviso, estadísticas y eliminar cuenta</small></span>
              <IonIcon icon={chevronForward} aria-hidden="true" className="menu__flecha" />
            </button>
          </nav>
        </div>
      </IonContent>
    </IonPage>
  );
}
