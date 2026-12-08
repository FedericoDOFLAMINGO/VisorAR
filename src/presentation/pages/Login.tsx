import { useState } from 'react';
import { IonButton, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonPage, IonSpinner } from '@ionic/react';
import { checkmarkCircle, logoGoogle } from 'ionicons/icons';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { AvisoPrivacidadModal } from '../components/AvisoPrivacidadModal';
import { useAuthContext } from '../context/AuthContext';
import { useLogin } from '../hooks/useLogin';

interface EstadoLogin {
  registrado?: boolean;
  correo?: string;
}

export default function Login() {
  const navigate = useNavigate();
  const { usuario, auth } = useAuthContext();
  const estado = (useLocation().state ?? {}) as EstadoLogin;
  const vm = useLogin(estado.correo ?? '');
  const [avisoAbierto, setAvisoAbierto] = useState(false);

  if (usuario) return <Navigate to="/home" replace />;

  const alEnviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await vm.enviar()) navigate('/home', { replace: true });
  };

  const alGoogle = async () => {
    if (await vm.entrarConGoogle()) navigate('/home', { replace: true });
  };

  return (
    <IonPage>
      <IonContent fullscreen>
        <div className="pantalla">
          <header className="hero">
            <Logo size={72} />
            <h1>VisorAR</h1>
            <p>Mide tu espacio y descubre si cabe.</p>
          </header>

          <form className="tarjeta" onSubmit={alEnviar} noValidate>
            <h2 className="tarjeta__titulo">Inicia sesión</h2>

            {estado.registrado && !vm.mensaje && (
              <p className="aviso-exito" role="status">
                <IonIcon icon={checkmarkCircle} aria-hidden="true" />
                Tu cuenta quedó lista. Ahora puedes iniciar sesión.
              </p>
            )}

            <IonInput
              label="Correo electrónico" labelPlacement="floating" fill="outline" type="email"
              inputMode="email" autocomplete="email"
              value={vm.correo} className={vm.errores.correo ? 'ion-invalid ion-touched' : ''} errorText={vm.errores.correo}
              onIonInput={(e) => vm.cambiarCorreo(String(e.detail.value ?? ''))}
            />
            <IonInput
              label="Contraseña" labelPlacement="floating" fill="outline" type="password" autocomplete="current-password"
              value={vm.contrasena} className={vm.errores.contrasena ? 'ion-invalid ion-touched' : ''} errorText={vm.errores.contrasena}
              onIonInput={(e) => vm.cambiarContrasena(String(e.detail.value ?? ''))}
            >
              <IonInputPasswordToggle slot="end" />
            </IonInput>

            {auth.modo === 'nube' && (
              <p className="enlace-derecha">
                <Link to="/recuperar" state={{ correo: vm.correo }}>¿Olvidaste tu contraseña?</Link>
              </p>
            )}

            {vm.mensaje && <p className="error-texto error-texto--caja" role="alert">{vm.mensaje}</p>}

            <IonButton type="submit" expand="block" size="large" disabled={vm.enviando}>
              {vm.enviando ? <IonSpinner name="crescent" /> : 'Entrar'}
            </IonButton>

            {auth.permiteGoogle && (
              <>
                <div className="separador"><span>o</span></div>
                <IonButton expand="block" fill="outline" color="dark" className="boton-google" disabled={vm.enviando} onClick={alGoogle}>
                  <IonIcon slot="start" icon={logoGoogle} /> Continuar con Google
                </IonButton>
              </>
            )}

            <p className="enlace-pie">
              ¿Aún no tienes cuenta? <Link to="/registro">Regístrate</Link>
            </p>
            <p className="enlace-pie enlace-pie--chico">
              <button type="button" className="enlace-boton" onClick={() => setAvisoAbierto(true)}>
                Aviso de privacidad
              </button>
            </p>
          </form>
        </div>

        <AvisoPrivacidadModal abierto={avisoAbierto} modo="leer" onCerrar={() => setAvisoAbierto(false)} />
      </IonContent>
    </IonPage>
  );
}