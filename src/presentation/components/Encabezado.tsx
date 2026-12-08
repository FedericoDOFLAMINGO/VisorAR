import type { ReactNode } from 'react';
import { IonBackButton, IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/react';

/** Barra superior de las pantallas internas, con botón de regresar. */
export function Encabezado({ titulo, atras = '/home', fin }: { titulo: string; atras?: string; fin?: ReactNode }) {
  return (
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonBackButton defaultHref={atras} text="" />
        </IonButtons>
        <IonTitle>{titulo}</IonTitle>
        {fin && <IonButtons slot="end">{fin}</IonButtons>}
      </IonToolbar>
    </IonHeader>
  );
}
