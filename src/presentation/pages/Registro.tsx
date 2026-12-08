import { useState } from 'react';
import {
  IonButton, IonCheckbox, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonPage, IonSpinner,
} from '@ionic/react';
import { documentTextOutline } from 'ionicons/icons';
import { useNavigate, Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { ReglasContrasena } from '../components/ReglasContrasena';
import { AvisoPrivacidadModal } from '../components/AvisoPrivacidadModal';
import { useRegistro } from '../hooks/useRegistro';

export default function Registro() {
  const navigate = useNavigate();
  const { datos, cambiar, tocar, errorDe, enviar, enviando, falloInesperado } = useRegistro();
  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const [avisoLeido, setAvisoLeido] = useState(false);

  const claseError = (campo: Parameters<typeof errorDe>[0]) => (errorDe(campo) ? 'ion-invalid ion-touched' : '');

  const alEnviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const usuario = await enviar();
    if (usuario) navigate('/login', { replace: true, state: { registrado: true, correo: usuario.correo } });
  };

  return (
    <IonPage>
      <IonContent fullscreen>
        <div className="pantalla">
          <header className="hero hero--chico">
            <Logo size={56} />
            <h1>Crea tu cuenta</h1>
            <p>Un par de datos y listo.</p>
          </header>

          <form className="tarjeta" onSubmit={alEnviar} noValidate>
            <IonInput
              label="Nombre completo" labelPlacement="floating" fill="outline" autocomplete="name"
              value={datos.nombre} className={claseError('nombre')} errorText={errorDe('nombre')}
              onIonInput={(e) => cambiar('nombre', String(e.detail.value ?? ''))} onIonBlur={() => tocar('nombre')}
            />
            <IonInput
              label="Correo electrónico" labelPlacement="floating" fill="outline" type="email"
              inputMode="email" autocomplete="email"
              value={datos.correo} className={claseError('correo')} errorText={errorDe('correo')}
              onIonInput={(e) => cambiar('correo', String(e.detail.value ?? ''))} onIonBlur={() => tocar('correo')}
            />
            <IonInput
              label="Contraseña" labelPlacement="floating" fill="outline" type="password" autocomplete="new-password"
              value={datos.contrasena} className={claseError('contrasena')} errorText={errorDe('contrasena')}
              onIonInput={(e) => cambiar('contrasena', String(e.detail.value ?? ''))} onIonBlur={() => tocar('contrasena')}
            >
              <IonInputPasswordToggle slot="end" />
            </IonInput>
            <ReglasContrasena contrasena={datos.contrasena} />
            <p className="ayuda ayuda--campo">
              Al crear la cuenta revisamos que tu contraseña no aparezca en filtraciones conocidas (Pwned Passwords).
            </p>
            <IonInput
              label="Repite la contraseña" labelPlacement="floating" fill="outline" type="password" autocomplete="new-password"
              value={datos.confirmacion} className={claseError('confirmacion')} errorText={errorDe('confirmacion')}
              onIonInput={(e) => cambiar('confirmacion', String(e.detail.value ?? ''))} onIonBlur={() => tocar('confirmacion')}
            >
              <IonInputPasswordToggle slot="end" />
            </IonInput>

            <section className={`consentimiento ${errorDe('aceptaAviso') ? 'consentimiento--error' : ''}`}>
              <h2>Tus datos personales</h2>
              <p>
                Antes de crear la cuenta necesitamos que leas cómo cuidamos tu información. Tarda un minuto.
              </p>
              <IonButton fill="outline" size="small" onClick={() => setAvisoAbierto(true)}>
                <IonIcon slot="start" icon={documentTextOutline} />
                {avisoLeido ? 'Volver a leer el aviso' : 'Leer aviso de privacidad'}
              </IonButton>

              <IonCheckbox
                checked={datos.aceptaAviso} disabled={!avisoLeido} labelPlacement="end" justify="start"
                onIonChange={(e) => { cambiar('aceptaAviso', e.detail.checked); tocar('aceptaAviso'); }}
              >
                <span className="checkbox-texto">
                  He leído y acepto el aviso de privacidad (necesario)
                </span>
              </IonCheckbox>
              {!avisoLeido && !errorDe('aceptaAviso') && (
                <p className="ayuda">La casilla se activa cuando termines de leer el aviso.</p>
              )}
              {errorDe('aceptaAviso') && <p className="error-texto" role="alert">{errorDe('aceptaAviso')}</p>}

              <IonCheckbox
                checked={datos.finalidadesSecundarias} labelPlacement="end" justify="start"
                onIonChange={(e) => cambiar('finalidadesSecundarias', e.detail.checked)}
              >
                <span className="checkbox-texto">
                  Quiero ayudar a mejorar VisorAR con estadísticas anónimas de uso (opcional)
                </span>
              </IonCheckbox>
            </section>

            {falloInesperado && (
              <p className="error-texto error-texto--caja" role="alert">
                No pudimos crear la cuenta. Inténtalo de nuevo en un momento.
              </p>
            )}

            <IonButton type="submit" expand="block" size="large" disabled={enviando}>
              {enviando ? <IonSpinner name="crescent" /> : 'Crear cuenta'}
            </IonButton>
            <p className="enlace-pie">
              ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
            </p>
          </form>
        </div>

        <AvisoPrivacidadModal
          abierto={avisoAbierto}
          modo="consentir"
          onCerrar={() => setAvisoAbierto(false)}
          onAceptar={() => {
            setAvisoLeido(true);
            cambiar('aceptaAviso', true);
            setAvisoAbierto(false);
          }}
        />
      </IonContent>
    </IonPage>
  );
}