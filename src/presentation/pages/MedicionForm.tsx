import { useEffect, useState } from 'react';
import { IonAlert, IonButton, IonContent, IonIcon, IonInput, IonPage, IonSpinner, IonTextarea, useIonToast } from '@ionic/react';
import { scanOutline, trashOutline } from 'ionicons/icons';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { validarMedicion, type CampoMedicion, type DatosMedicion } from '../../domain/medicion';
import { CampoCm } from '../components/CampoCm';
import { Encabezado } from '../components/Encabezado';
import { useSesion } from '../context/AuthContext';
import { useFormulario } from '../hooks/useFormulario';
import { useMedirAR } from '../hooks/useMedirAR';
import { useRegresar } from '../hooks/useRegresar';

/** Formulario para crear (/mediciones/nueva) o editar (/mediciones/:id) una medición. */
export default function MedicionForm() {
  const { id } = useParams();
  const [query] = useSearchParams();
  const navigate = useNavigate();
  const [toast] = useIonToast();
  const { servicios, uid } = useSesion();
  const ar = useMedirAR();
  const regresar = useRegresar();
  const [cargando, setCargando] = useState(Boolean(id));
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  const f = useFormulario<DatosMedicion, CampoMedicion>(
    {
      nombre: '',
      distanciaCm: query.get('cm') ?? '',
      nota: '',
      origen: query.get('origen') === 'ar' ? 'ar' : 'manual',
    },
    validarMedicion,
  );
  const { setDatos } = f;

  useEffect(() => {
    if (!id) return;
    servicios.mediciones.obtener(uid, id).then((m) => {
      if (m) setDatos({ nombre: m.nombre, distanciaCm: String(m.distanciaCm), nota: m.nota, origen: m.origen });
      else navigate('/mediciones', { replace: true });
      setCargando(false);
    });
  }, [id, uid, servicios, setDatos, navigate]);

  const medirAR = async () => {
    const cm = await ar.medir();
    if (cm !== null) {
      f.cambiar('distanciaCm', String(cm));
      f.cambiar('origen', 'ar');
    }
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await f.enviar(async (d) => servicios.mediciones.guardar(uid, d, id));
    if (ok) {
      await toast({ message: id ? 'Medición actualizada.' : 'Medición guardada.', duration: 1800, color: 'success' });
      regresar('/mediciones');
    }
  };

  const borrar = async () => {
    if (!id) return;
    await servicios.mediciones.eliminar(uid, id);
    regresar('/mediciones');
  };

  return (
    <IonPage>
      <Encabezado
        titulo={id ? 'Editar medición' : 'Nueva medición'}
        atras="/mediciones"
        fin={id && (
          <IonButton color="danger" onClick={() => setConfirmarBorrado(true)} aria-label="Eliminar medición">
            <IonIcon slot="icon-only" icon={trashOutline} />
          </IonButton>
        )}
      />
      <IonContent>
        {cargando ? (
          <div className="centrado"><IonSpinner name="crescent" /></div>
        ) : (
          <form className="pagina formulario" onSubmit={guardar} noValidate>
            <IonInput
              label="Nombre" labelPlacement="floating" fill="outline" placeholder="Ej. Pared de la sala" maxlength={50} counter
              value={f.datos.nombre} className={f.errorDe('nombre') ? 'ion-invalid ion-touched' : ''} errorText={f.errorDe('nombre')}
              onIonInput={(e) => f.cambiar('nombre', String(e.detail.value ?? ''))} onIonBlur={() => f.tocar('nombre')}
            />
            <CampoCm
              etiqueta="Distancia" valor={f.datos.distanciaCm} error={f.errorDe('distanciaCm')}
              onCambio={(v) => { f.cambiar('distanciaCm', v); f.cambiar('origen', 'manual'); }}
              onTocar={() => f.tocar('distanciaCm')}
              onMedirAR={ar.disponible ? medirAR : undefined}
            />
            {f.datos.origen === 'ar' && (
              <p className="ayuda con-icono-chico"><IonIcon icon={scanOutline} aria-hidden="true" /> Medida con ARCore. Puede variar unos centímetros según la luz y la superficie.</p>
            )}
            <IonTextarea
              label="Nota (opcional)" labelPlacement="floating" fill="outline" autoGrow maxlength={200} counter
              value={f.datos.nota} className={f.errorDe('nota') ? 'ion-invalid ion-touched' : ''} errorText={f.errorDe('nota')}
              onIonInput={(e) => f.cambiar('nota', String(e.detail.value ?? ''))} onIonBlur={() => f.tocar('nota')}
            />
            <IonButton type="submit" expand="block" size="large" disabled={f.guardando}>
              {f.guardando ? <IonSpinner name="crescent" /> : 'Guardar'}
            </IonButton>
          </form>
        )}
        <IonAlert
          isOpen={confirmarBorrado}
          header="¿Eliminar medición?"
          message="Esta acción no se puede deshacer."
          buttons={[{ text: 'Cancelar', role: 'cancel' }, { text: 'Eliminar', role: 'destructive', handler: () => { void borrar(); } }]}
          onDidDismiss={() => setConfirmarBorrado(false)}
        />
      </IonContent>
    </IonPage>
  );
}
