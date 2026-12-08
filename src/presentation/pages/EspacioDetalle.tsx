import { useCallback, useState } from 'react';
import {
  IonAlert, IonButton, IonContent, IonFab, IonFabButton, IonIcon, IonItem, IonItemOption, IonItemOptions,
  IonItemSliding, IonLabel, IonList, IonPage, IonProgressBar, IonSpinner, useIonViewWillEnter,
} from '@ionic/react';
import { add, checkmarkCircle, closeCircle, createOutline, trashOutline } from 'ionicons/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { cabeCaja, ocupacionPiso, type Caja, type Espacio } from '../../domain/espacio';
import { formatoCm } from '../../domain/medicion';
import { Encabezado } from '../components/Encabezado';
import { useSesion } from '../context/AuthContext';
import { useRegresar } from '../hooks/useRegresar';

/** Detalle de un espacio con su catálogo de cajas y si cada una cabe. */
export default function EspacioDetalle() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const regresar = useRegresar();
  const { servicios, uid } = useSesion();
  const [espacio, setEspacio] = useState<Espacio | null>(null);
  const [borrarEspacio, setBorrarEspacio] = useState(false);
  const [cajaPorBorrar, setCajaPorBorrar] = useState<Caja | null>(null);

  const cargar = useCallback(async () => {
    const e = await servicios.espacios.obtener(uid, id);
    if (!e) navigate('/espacios', { replace: true });
    else setEspacio(e);
  }, [servicios, uid, id, navigate]);

  useIonViewWillEnter(() => {
    void cargar();
  }, [cargar]);

  const eliminarEspacio = async () => {
    await servicios.espacios.eliminar(uid, id);
    regresar('/espacios');
  };

  const eliminarCaja = async (c: Caja) => {
    const e = await servicios.espacios.eliminarCaja(uid, id, c.id);
    if (e) setEspacio(e);
  };

  const ocupacion = espacio ? ocupacionPiso(espacio) : 0;

  return (
    <IonPage>
      <Encabezado
        titulo={espacio?.nombre ?? 'Espacio'}
        atras="/espacios"
        fin={
          <>
            <IonButton onClick={() => navigate(`/espacios/${id}/editar`)} aria-label="Editar espacio">
              <IonIcon slot="icon-only" icon={createOutline} />
            </IonButton>
            <IonButton color="danger" onClick={() => setBorrarEspacio(true)} aria-label="Eliminar espacio">
              <IonIcon slot="icon-only" icon={trashOutline} />
            </IonButton>
          </>
        }
      />
      <IonContent>
        {!espacio ? (
          <div className="centrado"><IonSpinner name="crescent" /></div>
        ) : (
          <div className="pagina">
            <section className="tarjeta tarjeta--plana">
              <dl className="datos datos--3">
                <div><dt>Ancho</dt><dd>{formatoCm(espacio.anchoCm)}</dd></div>
                <div><dt>Largo</dt><dd>{formatoCm(espacio.largoCm)}</dd></div>
                <div><dt>Alto</dt><dd>{formatoCm(espacio.altoCm)}</dd></div>
              </dl>
              <div>
                <p className="ayuda">Piso ocupado por las cajas: <strong>{ocupacion}%</strong></p>
                <IonProgressBar value={Math.min(ocupacion, 100) / 100} color={ocupacion > 100 ? 'danger' : 'primary'} />
                {ocupacion > 100 && <p className="error-texto">Juntas ocupan más piso del que hay. No caben todas a la vez.</p>}
              </div>
            </section>

            <h2 className="subtitulo">Cajas ({espacio.cajas.length})</h2>
            {espacio.cajas.length === 0 ? (
              <div className="vacio vacio--chico">
                <p>Agrega la caja de un mueble con sus medidas para saber si cabe en este espacio.</p>
              </div>
            ) : (
              <IonList inset className="lista">
                {espacio.cajas.map((c) => {
                  const r = cabeCaja(espacio, c);
                  return (
                    <IonItemSliding key={c.id}>
                      <IonItem button detail onClick={() => navigate(`/espacios/${id}/cajas/${c.id}`)}>
                        <IonIcon slot="start" icon={r.cabe ? checkmarkCircle : closeCircle} color={r.cabe ? 'success' : 'danger'} aria-hidden="true" />
                        <IonLabel>
                          <h3>{c.nombre}</h3>
                          <p>{formatoCm(c.anchoCm)} × {formatoCm(c.largoCm)} × {formatoCm(c.altoCm)}</p>
                          <p className={r.cabe ? 'texto-ok' : 'texto-mal'}>
                            {r.cabe ? (r.girada ? 'Cabe si la giras' : 'Cabe') : `No cabe. ${r.motivo}`}
                          </p>
                        </IonLabel>
                      </IonItem>
                      <IonItemOptions side="end">
                        <IonItemOption color="danger" onClick={() => setCajaPorBorrar(c)}>
                          <IonIcon slot="icon-only" icon={trashOutline} />
                        </IonItemOption>
                      </IonItemOptions>
                    </IonItemSliding>
                  );
                })}
              </IonList>
            )}
          </div>
        )}

        <IonFab slot="fixed" vertical="bottom" horizontal="end">
          <IonFabButton onClick={() => navigate(`/espacios/${id}/cajas/nueva`)} aria-label="Agregar caja">
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <IonAlert
          isOpen={borrarEspacio}
          header="¿Eliminar espacio?"
          message="Se borrarán el espacio y todas sus cajas."
          buttons={[{ text: 'Cancelar', role: 'cancel' }, { text: 'Eliminar', role: 'destructive', handler: () => { void eliminarEspacio(); } }]}
          onDidDismiss={() => setBorrarEspacio(false)}
        />
        <IonAlert
          isOpen={cajaPorBorrar !== null}
          header="¿Quitar caja?"
          message={cajaPorBorrar ? `Se quitará “${cajaPorBorrar.nombre}”.` : ''}
          buttons={[{ text: 'Cancelar', role: 'cancel' }, { text: 'Quitar', role: 'destructive', handler: () => { if (cajaPorBorrar) void eliminarCaja(cajaPorBorrar); } }]}
          onDidDismiss={() => setCajaPorBorrar(null)}
        />
      </IonContent>
    </IonPage>
  );
}
