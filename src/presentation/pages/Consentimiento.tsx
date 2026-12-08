import { useState } from 'react';
import { IonButton, IonCheckbox, IonContent, IonIcon, IonPage, IonSpinner } from '@ionic/react';
import { documentTextOutline } from 'ionicons/icons';
import { Navigate, useNavigate } from 'react-router-dom';
import { VERSION_AVISO } from '../../domain/aviso';
import { necesitaConsentimiento } from '../../domain/Usuario';
import { AvisoPrivacidadModal } from '../components/AvisoPrivacidadModal';
import { Logo } from '../components/Logo';
import { useAuthContext } from '../context/AuthContext';

/**
 * Se muestra cuando la persona entró con Google por primera vez (todavía no hay perfil)
 * o cuando aceptó una versión anterior del aviso. Sin aceptar no puede usar la app.
 */
export default function Consentimiento() {
  const navigate = useNavigate();
  const { auth, usuario, setUsuario, cerrarSesion } = useAuthContext();
  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const [leido, setLeido] = useState(false);
  const [acepta, setAcepta] = useState(false);
  const [estadisticas, setEstadisticas] = useState(Boolean(usuario?.consentimiento?.finalidadesSecundarias));
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(false);

  if (!usuario) return <Navigate to="/login" replace />;
  if (!necesitaConsentimiento(usuario, VERSION_AVISO)) return <Navigate to="/home" replace />;

  const esActualizacion = usuario.consentimiento !== null;

  const continuar = async () => {
    setEnviando(true);
    setError(false);
    try {
      const actualizado = await auth.aceptarAviso(usuario.id, estadisticas);
      if (!actualizado) throw new Error('sin usuario');
      setUsuario(actualizado);
      navigate('/home', { replace: true });
    } catch {
      setError(true);
    } finally {
      setEnviando(false);
    }
  };

  const noAcepto = async () => {
    await cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <IonPage>
      <IonContent fullscreen>
        <div className="pantalla">
          <header className="hero hero--chico">
            <Logo size={56} />
            <h1>{esActualizacion ? 'Actualizamos el aviso' : `Hola, ${usuario.nombre.split(' ')[0]}`}</h1>
            <p>{esActualizacion ? `Versión ${VERSION_AVISO}` : 'Un último paso antes de entrar.'}</p>
          </header>

          <div className="tarjeta">
            <section className="consentimiento">
              <h2>Tus datos personales</h2>
              <p>
                {esActualizacion
                  ? 'Ahora tus mediciones se guardan en la nube con Firebase (Google), puedes entrar con tu cuenta de Google y revisamos que tu contraseña no esté filtrada. Por eso necesitamos que leas y aceptes otra vez el aviso.'
                  : 'Entraste con Google. Antes de crear tu perfil necesitamos que leas cómo cuidamos tu información.'}
              </p>
              <IonButton fill="outline" size="small" onClick={() => setAvisoAbierto(true)}>
                <IonIcon slot="start" icon={documentTextOutline} />
                {leido ? 'Volver a leer el aviso' : 'Leer aviso de privacidad'}
              </IonButton>
              <IonCheckbox checked={acepta} disabled={!leido} labelPlacement="end" justify="start" onIonChange={(e) => setAcepta(e.detail.checked)}>
                <span className="checkbox-texto">He leído y acepto el aviso de privacidad (necesario)</span>
              </IonCheckbox>
              {!leido && <p className="ayuda">La casilla se activa cuando termines de leer el aviso.</p>}
              <IonCheckbox checked={estadisticas} labelPlacement="end" justify="start" onIonChange={(e) => setEstadisticas(e.detail.checked)}>
                <span className="checkbox-texto">Quiero ayudar a mejorar VisorAR con estadísticas anónimas de uso (opcional)</span>
              </IonCheckbox>
            </section>

            {error && <p className="error-texto error-texto--caja" role="alert">No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.</p>}

            <IonButton expand="block" size="large" disabled={!acepta || enviando} onClick={continuar}>
              {enviando ? <IonSpinner name="crescent" /> : 'Continuar'}
            </IonButton>
            <IonButton expand="block" fill="clear" color="medium" onClick={noAcepto}>No acepto, salir</IonButton>
          </div>
        </div>

        <AvisoPrivacidadModal
          abierto={avisoAbierto}
          modo="consentir"
          onCerrar={() => setAvisoAbierto(false)}
          onAceptar={() => {
            setLeido(true);
            setAcepta(true);
            setAvisoAbierto(false);
          }}
        />
      </IonContent>
    </IonPage>
  );
}
