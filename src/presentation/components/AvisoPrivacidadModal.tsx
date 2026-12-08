import { useCallback, useRef, useState } from 'react';
import { IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonModal, IonTitle, IonToolbar } from '@ionic/react';
import { arrowDown, closeOutline } from 'ionicons/icons';
import { FECHA_AVISO, SECCIONES_AVISO, VERSION_AVISO } from '../../domain/aviso';

interface Props {
  abierto: boolean;
  /** "consentir": hay que llegar al final para poder aceptar. "leer": solo consulta. */
  modo: 'consentir' | 'leer';
  onAceptar?: () => void;
  onCerrar: () => void;
}

export function AvisoPrivacidadModal({ abierto, modo, onAceptar, onCerrar }: Props) {
  const contenido = useRef<HTMLIonContentElement>(null);
  const [llegoAlFinal, setLlegoAlFinal] = useState(false);

  const revisarScroll = useCallback(async () => {
    const el = await contenido.current?.getScrollElement();
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setLlegoAlFinal(true);
  }, []);

  const puedeAceptar = modo === 'consentir' && llegoAlFinal;

  return (
    <IonModal
      isOpen={abierto}
      onDidPresent={revisarScroll}
      onDidDismiss={() => {
        setLlegoAlFinal(false);
        onCerrar();
      }}
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>Aviso de privacidad</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onCerrar} aria-label="Cerrar">
              <IonIcon icon={closeOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent ref={contenido} scrollEvents onIonScroll={revisarScroll} className="aviso">
        <article className="aviso__texto">
          <p className="aviso__version">VisorAR · Versión {VERSION_AVISO} · {FECHA_AVISO}</p>
          {SECCIONES_AVISO.map((s) => (
            <section key={s.titulo}>
              <h2>{s.titulo}</h2>
              {s.parrafos?.map((p) => <p key={p}>{p}</p>)}
              {s.lista && <ul>{s.lista.map((i) => <li key={i}>{i}</li>)}</ul>}
            </section>
          ))}
          <p className="aviso__fin">— Fin del aviso —</p>
        </article>
      </IonContent>

      <IonFooter className="aviso__pie">
        {modo === 'consentir' ? (
          <div className="aviso__acciones">
            {!llegoAlFinal && (
              <p className="aviso__pista">
                <IonIcon icon={arrowDown} aria-hidden="true" /> Desplázate hasta el final para poder aceptar.
              </p>
            )}
            <IonButton expand="block" disabled={!puedeAceptar} onClick={onAceptar}>
              Acepto el aviso de privacidad
            </IonButton>
            <IonButton expand="block" fill="clear" color="medium" onClick={onCerrar}>
              No acepto
            </IonButton>
          </div>
        ) : (
          <div className="aviso__acciones">
            <IonButton expand="block" onClick={onCerrar}>Cerrar</IonButton>
          </div>
        )}
      </IonFooter>
    </IonModal>
  );
}