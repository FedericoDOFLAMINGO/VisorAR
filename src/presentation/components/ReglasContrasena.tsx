import { IonIcon } from '@ionic/react';
import { checkmarkCircle, ellipseOutline } from 'ionicons/icons';
import { reglasContrasena } from '../../domain/validaciones';

const ETIQUETAS = [
  ['longitud', 'Al menos 8 caracteres'],
  ['mayuscula', 'Una letra mayúscula'],
  ['minuscula', 'Una letra minúscula'],
  ['numero', 'Un número'],
] as const;

export function ReglasContrasena({ contrasena }: { contrasena: string }) {
  const reglas = reglasContrasena(contrasena);
  return (
    <ul className="reglas" aria-label="Requisitos de la contraseña">
      {ETIQUETAS.map(([clave, texto]) => (
        <li key={clave} className={reglas[clave] ? 'cumple' : ''}>
          <IonIcon icon={reglas[clave] ? checkmarkCircle : ellipseOutline} aria-hidden="true" />
          <span>{texto}</span>
          <span className="solo-lectores">{reglas[clave] ? ' (cumple)' : ' (pendiente)'}</span>
        </li>
      ))}
    </ul>
  );
}