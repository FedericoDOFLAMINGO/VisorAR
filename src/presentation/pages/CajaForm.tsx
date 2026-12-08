import { useEffect, useState } from 'react';
import { IonContent, IonIcon, IonPage, IonSpinner, useIonToast } from '@ionic/react';
import { checkmarkCircle, closeCircle } from 'ionicons/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { cabeCaja, leerMedidas, validarMedidas, type DatosMedidas, type Espacio } from '../../domain/espacio';
import { Encabezado } from '../components/Encabezado';
import { FormularioMedidas } from '../components/FormularioMedidas';
import { useSesion } from '../context/AuthContext';
import { useRegresar } from '../hooks/useRegresar';

const VACIO: DatosMedidas = { nombre: '', anchoCm: '', largoCm: '', altoCm: '' };

/** Agregar (/espacios/:id/cajas/nueva) o editar (/espacios/:id/cajas/:cajaId) una caja. */
export default function CajaForm() {
  const { id = '', cajaId } = useParams();
  const navigate = useNavigate();
  const regresar = useRegresar();
  const [toast] = useIonToast();
  const { servicios, uid } = useSesion();
  const [espacio, setEspacio] = useState<Espacio | null>(null);
  const [inicial, setInicial] = useState<DatosMedidas | null>(null);

  useEffect(() => {
    servicios.espacios.obtener(uid, id).then((e) => {
      if (!e) return navigate('/espacios', { replace: true });
      setEspacio(e);
      const c = cajaId ? e.cajas.find((x) => x.id === cajaId) : undefined;
      setInicial(c ? { nombre: c.nombre, anchoCm: String(c.anchoCm), largoCm: String(c.largoCm), altoCm: String(c.altoCm) } : VACIO);
    });
  }, [id, cajaId, uid, servicios, navigate]);

  const guardar = async (d: DatosMedidas) => {
    const r = await servicios.espacios.guardarCaja(uid, id, d, cajaId);
    if (r.ok) {
      await toast({ message: cajaId ? 'Caja actualizada.' : 'Caja agregada.', duration: 1800, color: 'success' });
      regresar(`/espacios/${id}`);
    }
    return r;
  };

  /** Vista previa en vivo: mientras escribe, le dice si cabe. */
  const vistaPrevia = (d: DatosMedidas) => {
    if (!espacio || Object.keys(validarMedidas({ ...d, nombre: d.nombre || 'x' })).length > 0) return null;
    const r = cabeCaja(espacio, leerMedidas(d));
    return (
      <p className={`resultado-cabe ${r.cabe ? 'resultado-cabe--ok' : 'resultado-cabe--mal'}`} role="status">
        <IonIcon icon={r.cabe ? checkmarkCircle : closeCircle} aria-hidden="true" />
        {r.cabe ? (r.girada ? `Cabe en ${espacio.nombre} si la giras.` : `Cabe en ${espacio.nombre}.`) : `No cabe en ${espacio.nombre}. ${r.motivo}`}
      </p>
    );
  };

  return (
    <IonPage>
      <Encabezado titulo={cajaId ? 'Editar caja' : 'Nueva caja'} atras={`/espacios/${id}`} />
      <IonContent>
        {inicial ? (
          <FormularioMedidas inicial={inicial} placeholderNombre="Ej. Sillón, refrigerador" onGuardar={guardar} extra={vistaPrevia} />
        ) : (
          <div className="centrado"><IonSpinner name="crescent" /></div>
        )}
      </IonContent>
    </IonPage>
  );
}
