import { useEffect, useState } from 'react';
import { IonContent, IonPage, IonSpinner, useIonToast } from '@ionic/react';
import { useNavigate, useParams } from 'react-router-dom';
import type { DatosMedidas } from '../../domain/espacio';
import { Encabezado } from '../components/Encabezado';
import { FormularioMedidas } from '../components/FormularioMedidas';
import { useSesion } from '../context/AuthContext';
import { useRegresar } from '../hooks/useRegresar';

const VACIO: DatosMedidas = { nombre: '', anchoCm: '', largoCm: '', altoCm: '' };

/** Crear (/espacios/nuevo) o editar (/espacios/:id/editar) un espacio. */
export default function EspacioForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [toast] = useIonToast();
  const { servicios, uid } = useSesion();
  const regresar = useRegresar();
  const [inicial, setInicial] = useState<DatosMedidas | null>(id ? null : VACIO);

  useEffect(() => {
    if (!id) return;
    servicios.espacios.obtener(uid, id).then((e) => {
      if (!e) return navigate('/espacios', { replace: true });
      setInicial({ nombre: e.nombre, anchoCm: String(e.anchoCm), largoCm: String(e.largoCm), altoCm: String(e.altoCm) });
    });
  }, [id, uid, servicios, navigate]);

  const guardar = async (d: DatosMedidas) => {
    const r = await servicios.espacios.guardar(uid, d, id);
    if (r.ok) {
      await toast({ message: id ? 'Espacio actualizado.' : 'Espacio guardado. Ahora agrega tus cajas.', duration: 2000, color: 'success' });
      if (id) regresar(`/espacios/${id}`);
      else navigate(`/espacios/${r.valor.id}`, { replace: true });
    }
    return r;
  };

  return (
    <IonPage>
      <Encabezado titulo={id ? 'Editar espacio' : 'Nuevo espacio'} atras={id ? `/espacios/${id}` : '/espacios'} />
      <IonContent>
        {inicial ? (
          <FormularioMedidas inicial={inicial} placeholderNombre="Ej. Recámara, hueco del refri" onGuardar={guardar} />
        ) : (
          <div className="centrado"><IonSpinner name="crescent" /></div>
        )}
      </IonContent>
    </IonPage>
  );
}
