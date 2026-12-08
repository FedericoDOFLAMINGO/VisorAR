import { IonButton, IonIcon, IonInput } from '@ionic/react';
import { scanOutline } from 'ionicons/icons';

interface Props {
  etiqueta: string;
  valor: string;
  error?: string;
  onCambio: (v: string) => void;
  onTocar: () => void;
  /** Si viene, se muestra un botón para tomar la medida con ARCore. */
  onMedirAR?: () => void;
}

/** Campo numérico en centímetros, con botón opcional para medir con realidad aumentada. */
export function CampoCm({ etiqueta, valor, error, onCambio, onTocar, onMedirAR }: Props) {
  return (
    <div className="campo-cm">
      <IonInput
        label={etiqueta} labelPlacement="floating" fill="outline" inputMode="decimal" type="text"
        value={valor} className={error ? 'ion-invalid ion-touched' : ''} errorText={error}
        onIonInput={(e) => onCambio(String(e.detail.value ?? ''))} onIonBlur={onTocar}
      >
        <span slot="end" className="unidad">cm</span>
      </IonInput>
      {onMedirAR && (
        <IonButton fill="outline" className="campo-cm__ar" onClick={onMedirAR} aria-label={`Medir ${etiqueta.toLowerCase()} con AR`}>
          <IonIcon slot="icon-only" icon={scanOutline} />
        </IonButton>
      )}
    </div>
  );
}
