import { useState } from 'react';
import { IonButton, IonContent, IonIcon, IonInput, IonPage, IonSpinner } from '@ionic/react';
import { mailOutline } from 'ionicons/icons';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useAuthContext } from '../context/AuthContext';

/** Formulario de "olvidé mi contraseña": Firebase manda el correo para crear una nueva. */
export default function Recuperar() {
  const { auth } = useAuthContext();
  const inicial = ((useLocation().state ?? {}) as { correo?: string }).correo ?? '';
  const [correo, setCorreo] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; mensaje?: string } | null>(null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setResultado(await auth.restablecerContrasena(correo));
    setEnviando(false);
  };

  return (
    <IonPage>
      <IonContent fullscreen>
        <div className="pantalla">
          <header className="hero hero--chico">
            <Logo size={56} />
            <h1>Recupera tu acceso</h1>
            <p>Te mandamos un enlace a tu correo.</p>
          </header>
          <form className="tarjeta" onSubmit={enviar} noValidate>
            <IonInput
              label="Correo electrónico" labelPlacement="floating" fill="outline" type="email" inputMode="email" autocomplete="email"
              value={correo} onIonInput={(e) => { setCorreo(String(e.detail.value ?? '')); setResultado(null); }}
            />
            {resultado && (
              <p className={resultado.ok ? 'aviso-exito' : 'error-texto error-texto--caja'} role={resultado.ok ? 'status' : 'alert'}>
                {resultado.ok && <IonIcon icon={mailOutline} aria-hidden="true" />}
                {resultado.mensaje}
              </p>
            )}
            <IonButton type="submit" expand="block" size="large" disabled={enviando}>
              {enviando ? <IonSpinner name="crescent" /> : 'Enviar enlace'}
            </IonButton>
            <p className="enlace-pie"><Link to="/login">Volver a iniciar sesión</Link></p>
          </form>
        </div>
      </IonContent>
    </IonPage>
  );
}
