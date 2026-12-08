import { useCallback, useState } from 'react';
import {
  IonContent, IonFab, IonFabButton, IonIcon, IonItem, IonLabel, IonList, IonNote, IonPage, IonRefresher,
  IonRefresherContent, IonSearchbar, IonSpinner, useIonViewWillEnter,
} from '@ionic/react';
import { add, cubeOutline, gridOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { cabeCaja, type Espacio } from '../../domain/espacio';
import { formatoCm } from '../../domain/medicion';
import { Encabezado } from '../components/Encabezado';
import { useSesion } from '../context/AuthContext';

/** Catálogo de espacios: cada uno con sus medidas y sus cajas. */
export default function Espacios() {
  const navigate = useNavigate();
  const { servicios, uid } = useSesion();
  const [items, setItems] = useState<Espacio[] | null>(null);
  const [error, setError] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    try {
      setItems(await servicios.espacios.listar(uid));
      setError(false);
    } catch {
      setError(true);
      setItems([]);
    }
  }, [servicios, uid]);

  useIonViewWillEnter(() => {
    void cargar();
  }, [cargar]);

  const filtro = busqueda.trim().toLowerCase();
  const visibles = (items ?? []).filter((e) => !filtro || e.nombre.toLowerCase().includes(filtro));

  return (
    <IonPage>
      <Encabezado titulo="Mis espacios" />
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={(e) => cargar().finally(() => e.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <div className="pagina">
          <IonSearchbar placeholder="Buscar espacio" value={busqueda} debounce={150} onIonInput={(e) => setBusqueda(String(e.detail.value ?? ''))} />

          {items === null && <div className="centrado"><IonSpinner name="crescent" /></div>}
          {error && <p className="error-texto error-texto--caja" role="alert">No se pudieron cargar los espacios. Revisa tu conexión.</p>}

          {items !== null && items.length === 0 && !error && (
            <div className="vacio">
              <IonIcon icon={gridOutline} aria-hidden="true" />
              <h2>Aún no tienes espacios</h2>
              <p>Registra un cuarto o un hueco con sus medidas y luego agrega las cajas de tus muebles para ver si caben.</p>
            </div>
          )}

          {visibles.length > 0 && (
            <IonList inset className="lista">
              {visibles.map((e) => {
                const noCaben = e.cajas.filter((c) => !cabeCaja(e, c).cabe).length;
                return (
                  <IonItem key={e.id} button detail onClick={() => navigate(`/espacios/${e.id}`)}>
                    <IonIcon slot="start" icon={cubeOutline} aria-hidden="true" className="lista__icono" />
                    <IonLabel>
                      <h3>{e.nombre}</h3>
                      <p>{formatoCm(e.anchoCm)} × {formatoCm(e.largoCm)} × {formatoCm(e.altoCm)}</p>
                    </IonLabel>
                    <IonNote slot="end" className={noCaben > 0 ? 'chip chip--mal' : 'chip'}>
                      {e.cajas.length} {e.cajas.length === 1 ? 'caja' : 'cajas'}{noCaben > 0 ? ` · ${noCaben} no cabe${noCaben > 1 ? 'n' : ''}` : ''}
                    </IonNote>
                  </IonItem>
                );
              })}
            </IonList>
          )}
          {items && items.length > 0 && visibles.length === 0 && <p className="ayuda centrado">Nada coincide con “{busqueda}”.</p>}
        </div>

        <IonFab slot="fixed" vertical="bottom" horizontal="end">
          <IonFabButton onClick={() => navigate('/espacios/nuevo')} aria-label="Nuevo espacio">
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>
      </IonContent>
    </IonPage>
  );
}
