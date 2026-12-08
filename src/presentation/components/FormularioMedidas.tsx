import { IonButton, IonInput, IonSpinner } from '@ionic/react';
import { validarMedidas, type CampoMedidas, type DatosMedidas, type ErroresMedidas } from '../../domain/espacio';
import { useFormulario } from '../hooks/useFormulario';
import { useMedirAR } from '../hooks/useMedirAR';
import { CampoCm } from './CampoCm';

interface Props {
  inicial: DatosMedidas;
  placeholderNombre: string;
  onGuardar: (d: DatosMedidas) => Promise<{ ok: true } | { ok: false; errores: ErroresMedidas }>;
  /** Contenido extra antes del botón (por ejemplo, el aviso de si cabe). */
  extra?: (datos: DatosMedidas) => React.ReactNode;
}

const CAMPOS: [Exclude<CampoMedidas, 'nombre'>, string][] = [
  ['anchoCm', 'Ancho'],
  ['largoCm', 'Largo (fondo)'],
  ['altoCm', 'Alto'],
];

/** Formulario de nombre + ancho, largo y alto. Lo usan Espacio y Caja. */
export function FormularioMedidas({ inicial, placeholderNombre, onGuardar, extra }: Props) {
  const f = useFormulario<DatosMedidas, CampoMedidas>(inicial, validarMedidas);
  const ar = useMedirAR();

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    await f.enviar(onGuardar);
  };

  return (
    <form className="pagina formulario" onSubmit={enviar} noValidate>
      <IonInput
        label="Nombre" labelPlacement="floating" fill="outline" placeholder={placeholderNombre} maxlength={50} counter
        value={f.datos.nombre} className={f.errorDe('nombre') ? 'ion-invalid ion-touched' : ''} errorText={f.errorDe('nombre')}
        onIonInput={(e) => f.cambiar('nombre', String(e.detail.value ?? ''))} onIonBlur={() => f.tocar('nombre')}
      />
      {CAMPOS.map(([campo, etiqueta]) => (
        <CampoCm
          key={campo} etiqueta={etiqueta} valor={f.datos[campo]} error={f.errorDe(campo)}
          onCambio={(v) => f.cambiar(campo, v)} onTocar={() => f.tocar(campo)}
          onMedirAR={ar.disponible ? async () => {
            const cm = await ar.medir();
            if (cm !== null) { f.cambiar(campo, String(cm)); f.tocar(campo); }
          } : undefined}
        />
      ))}
      {extra?.(f.datos)}
      <IonButton type="submit" expand="block" size="large" disabled={f.guardando}>
        {f.guardando ? <IonSpinner name="crescent" /> : 'Guardar'}
      </IonButton>
    </form>
  );
}
