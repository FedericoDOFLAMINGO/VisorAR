import { useState } from 'react';
import { IonAlert, IonButton, IonContent, IonIcon, IonItem, IonLabel, IonPage, IonToggle, useIonToast } from '@ionic/react';
import { shieldCheckmarkOutline, trashOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { AvisoPrivacidadModal } from '../components/AvisoPrivacidadModal';
import { Encabezado } from '../components/Encabezado';
import { useSesion } from '../context/AuthContext';

const formatoFecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' });

/** Mi privacidad: constancia del consentimiento, finalidad opcional y derecho de cancelación. */
export default function Privacidad() {
  const navigate = useNavigate();
  const [toast] = useIonToast();
  const { auth, usuario, setUsuario } = useSesion();
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const c = usuario.consentimiento;

  const cambiarFinalidad = async (activo: boolean) => {
    const actualizado = await auth.actualizarFinalidadesSecundarias(usuario.id, activo);
    if (actualizado) setUsuario(actualizado);
  };

  const borrarCuenta = async () => {
    setBorrando(true);
    const r = await auth.eliminarCuenta(usuario.id);
    setBorrando(false);
    if (!r.ok) {
      await toast({ message: r.mensaje, duration: 4500, color: 'danger' });
      return;
    }
    setUsuario(null);
    navigate('/login', { replace: true });
  };

  return (
    <IonPage>
      <Encabezado titulo="Mi privacidad" />
      <IonContent>
        <div className="pagina">
          <section className="tarjeta tarjeta--plana">
            <h2 className="con-icono"><IonIcon icon={shieldCheckmarkOutline} aria-hidden="true" /> Tu consentimiento</h2>
            <dl className="datos">
              <div><dt>Aviso aceptado</dt><dd>Versión {c?.versionAviso ?? '—'}</dd></div>
              <div><dt>Fecha</dt><dd>{c ? formatoFecha.format(new Date(c.aceptadoEn)) : '—'}</dd></div>
              <div><dt>Cuenta</dt><dd>{usuario.proveedor === 'google' ? 'Google' : 'Correo y contraseña'}</dd></div>
              <div><dt>Datos guardados en</dt><dd>{auth.modo === 'nube' ? 'Firebase (nube)' : 'Este dispositivo'}</dd></div>
            </dl>
            <IonItem lines="none" className="item-toggle">
              <IonToggle checked={Boolean(c?.finalidadesSecundarias)} onIonChange={(e) => cambiarFinalidad(e.detail.checked)}>
                <IonLabel className="ion-text-wrap">
                  Estadísticas anónimas de uso
                  <p className="ayuda">Activa Firebase Analytics. Sin nombre ni correo.</p>
                </IonLabel>
              </IonToggle>
            </IonItem>
            <div className="acciones-fila">
              <IonButton fill="outline" size="small" onClick={() => setAvisoAbierto(true)}>Ver aviso</IonButton>
              <IonButton fill="clear" color="danger" size="small" disabled={borrando} onClick={() => setConfirmarBorrado(true)}>
                <IonIcon slot="start" icon={trashOutline} /> Eliminar mi cuenta
              </IonButton>
            </div>
          </section>
        </div>

        <AvisoPrivacidadModal abierto={avisoAbierto} modo="leer" onCerrar={() => setAvisoAbierto(false)} />
        <IonAlert
          isOpen={confirmarBorrado}
          header="¿Eliminar tu cuenta?"
          message="Se borrarán tu cuenta, tus mediciones y tus espacios. Esta acción no se puede deshacer."
          buttons={[
            { text: 'Cancelar', role: 'cancel' },
            { text: 'Eliminar', role: 'destructive', handler: () => { void borrarCuenta(); } },
          ]}
          onDidDismiss={() => setConfirmarBorrado(false)}
        />
      </IonContent>
    </IonPage>
  );
}
