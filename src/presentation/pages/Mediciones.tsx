import { useCallback, useState } from 'react';
import {
  IonAlert, IonButton, IonContent, IonFab, IonFabButton, IonIcon, IonItem, IonItemOption, IonItemOptions,
  IonItemSliding, IonLabel, IonList, IonNote, IonPage, IonRefresher, IonRefresherContent, IonSearchbar, IonSpinner,
  useIonViewWillEnter,
} from '@ionic/react';
import { add, createOutline, resizeOutline, scanOutline, trashOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { formatoCm, type Medicion } from '../../domain/medicion';
import { Encabezado } from '../components/Encabezado';
import { useSesion } from '../context/AuthContext';
import { useMedirAR } from '../hooks/useMedirAR';

const formatoFecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' });

/** Catálogo de mediciones: lista, búsqueda, editar y eliminar. */
export default function Mediciones() {
  const navigate = useNavigate();
  const { servicios, uid } = useSesion();
  const ar = useMedirAR();
  const [items, setItems] = useState<Medicion[] | null>(null);
  const [error, setError] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [porBorrar, setPorBorrar] = useState<Medicion | null>(null);

  const cargar = useCallback(async () => {
    try {
      setItems(await servicios.mediciones.listar(uid));
      setError(false);
    } catch {
      setError(true);
      setItems([]);
    }
  }, [servicios, uid]);

  useIonViewWillEnter(() => {
    void cargar();
  }, [cargar]);

  const medirAR = async () => {
    const cm = await ar.medir();
    if (cm !== null) navigate(`/mediciones/nueva?cm=${cm}&origen=ar`);
  };

  const borrar = async (m: Medicion) => {
    await servicios.mediciones.eliminar(uid, m.id);
    await cargar();
  };

  const filtro = busqueda.trim().toLowerCase();
  const visibles = (items ?? []).filter((m) => !filtro || m.nombre.toLowerCase().includes(filtro));

  return (
    <IonPage>
      <Encabezado titulo="Mis mediciones" />
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={(e) => cargar().finally(() => e.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>

        <div className="pagina">
          {ar.disponible && (
            <IonButton expand="block" onClick={medirAR} disabled={ar.midiendo}>
              <IonIcon slot="start" icon={scanOutline} /> Medir con realidad aumentada
            </IonButton>
          )}
          <IonSearchbar
            placeholder="Buscar por nombre" value={busqueda} debounce={150}
            onIonInput={(e) => setBusqueda(String(e.detail.value ?? ''))}
          />

          {items === null && <div className="centrado"><IonSpinner name="crescent" /></div>}
          {error && <p className="error-texto error-texto--caja" role="alert">No se pudieron cargar las mediciones. Revisa tu conexión.</p>}

          {items !== null && items.length === 0 && !error && (
            <div className="vacio">
              <IonIcon icon={resizeOutline} aria-hidden="true" />
              <h2>Aún no tienes mediciones</h2>
              <p>{ar.disponible ? 'Mide con la cámara o' : 'Puedes'} capturar una medida a mano con el botón +.</p>
            </div>
          )}

          {visibles.length > 0 && (
            <IonList inset className="lista">
              {visibles.map((m) => (
                <IonItemSliding key={m.id}>
                  <IonItem button detail onClick={() => navigate(`/mediciones/${m.id}`)}>
                    <IonIcon slot="start" icon={m.origen === 'ar' ? scanOutline : createOutline} aria-hidden="true" className="lista__icono" />
                    <IonLabel>
                      <h3>{m.nombre}</h3>
                      <p>{m.origen === 'ar' ? 'Medida con AR' : 'Captura manual'} · {formatoFecha.format(new Date(m.actualizadaEn))}</p>
                    </IonLabel>
                    <IonNote slot="end" className="lista__valor">{formatoCm(m.distanciaCm)}</IonNote>
                  </IonItem>
                  <IonItemOptions side="end">
                    <IonItemOption color="danger" onClick={() => setPorBorrar(m)}>
                      <IonIcon slot="icon-only" icon={trashOutline} />
                    </IonItemOption>
                  </IonItemOptions>
                </IonItemSliding>
              ))}
            </IonList>
          )}
          {items && items.length > 0 && visibles.length === 0 && <p className="ayuda centrado">Nada coincide con “{busqueda}”.</p>}
        </div>

        <IonFab slot="fixed" vertical="bottom" horizontal="end">
          <IonFabButton onClick={() => navigate('/mediciones/nueva')} aria-label="Nueva medición">
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <IonAlert
          isOpen={porBorrar !== null}
          header="¿Eliminar medición?"
          message={porBorrar ? `Se borrará “${porBorrar.nombre}”.` : ''}
          buttons={[
            { text: 'Cancelar', role: 'cancel' },
            { text: 'Eliminar', role: 'destructive', handler: () => { if (porBorrar) void borrar(porBorrar); } },
          ]}
          onDidDismiss={() => setPorBorrar(null)}
        />
      </IonContent>
    </IonPage>
  );
}
