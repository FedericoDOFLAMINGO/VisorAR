/**
 * Versión 1.1: se agregan terceros que reciben datos (Firebase y Google),
 * por eso a quien aceptó la 1.0 se le pide aceptar otra vez.
 */
export const VERSION_AVISO = '1.1';
export const FECHA_AVISO = '2 de noviembre de 2026';

/** Cámbialo por el correo real del equipo antes de entregar. */
export const CONTACTO_PRIVACIDAD = 'privacidad@visorar.example';

export interface SeccionAviso {
  titulo: string;
  parrafos?: string[];
  lista?: string[];
}

export const SECCIONES_AVISO: SeccionAviso[] = [
  {
    titulo: '1. Quién es el responsable',
    parrafos: [
      'VisorAR es un proyecto escolar desarrollado por Fernando Federico Ledesma Hernández (matrícula 221181), del grupo IDGS 10-B de la Universidad Tecnológica de Aguascalientes, para la materia de Desarrollo Móvil Integral. Él es quien decide qué se hace con tus datos dentro de la aplicación.',
    ],
  },
  {
    titulo: '2. Qué datos pedimos',
    parrafos: ['Solo pedimos lo necesario para crear tu cuenta y guardar tus medidas:'],
    lista: [
      'Nombre y correo electrónico. Si entras con Google, recibimos los mismos dos datos de tu cuenta de Google.',
      'Contraseña. No la guardamos tal cual: Firebase Authentication la transforma con un algoritmo de un solo sentido y solo conserva ese resultado.',
      'Tus mediciones, espacios y cajas: nombres que tú escribes y medidas en centímetros.',
      'La fecha y la versión del aviso que aceptaste, como constancia de tu consentimiento.',
    ],
  },
  {
    titulo: '3. Datos que no pedimos',
    parrafos: [
      'No recabamos datos personales sensibles, ni tu ubicación, ni datos financieros. La app usa la cámara para medir con realidad aumentada; ese video se procesa en tu celular y no se guarda ni se envía a ningún lado.',
    ],
  },
  {
    titulo: '4. Para qué usamos tus datos',
    parrafos: ['Finalidades necesarias, sin las cuales la app no puede funcionar:'],
    lista: [
      'Crear y administrar tu cuenta.',
      'Verificar quién eres cuando inicias sesión.',
      'Guardar tus mediciones y espacios en la nube para que no los pierdas si cambias de celular.',
      'Revisar que tu contraseña no aparezca en filtraciones conocidas. Para esto solo se envían los primeros 5 caracteres de una huella (hash) de la contraseña al servicio Pwned Passwords; ni la contraseña ni la huella completa salen de tu celular.',
    ],
  },
  {
    titulo: '5. Finalidad opcional',
    parrafos: [
      'Si lo autorizas, usamos Firebase Analytics para contar de forma anónima qué funciones se usan más, como cuántas mediciones se guardan. Los eventos no llevan tu nombre ni tu correo. Es opcional: si no la activas, la app funciona igual. Puedes activarla o quitarla cuando quieras en Mi privacidad.',
    ],
  },
  {
    titulo: '6. Dónde se guardan y con quién se comparten',
    parrafos: [
      'Tus datos se guardan en Firebase (Authentication y Cloud Firestore), un servicio de Google LLC que puede tener sus servidores fuera de México. Google los trata solo por encargo de VisorAR para dar el servicio. Si entras con Google, Google sabe que usaste tu cuenta para entrar a VisorAR.',
      'Las reglas de la base de datos hacen que solo tú puedas leer y modificar tus datos. No vendemos ni transferimos tus datos a ninguna otra persona o empresa.',
    ],
  },
  {
    titulo: '7. Tus derechos',
    parrafos: [
      'Tienes derecho a conocer qué datos tenemos (acceso), corregirlos (rectificación), pedir que se eliminen (cancelación) y oponerte a que se usen para una finalidad (oposición). También puedes retirar tu consentimiento en cualquier momento.',
      `Dentro de la app puedes eliminar tu cuenta, tus mediciones y tus espacios desde Mi privacidad. Para cualquier otra solicitud, escribe a ${CONTACTO_PRIVACIDAD}.`,
    ],
  },
  {
    titulo: '8. Cambios a este aviso',
    parrafos: [
      `Si el aviso cambia, la app te lo mostrará y te pedirá de nuevo tu consentimiento. Esta es la versión ${VERSION_AVISO}, del ${FECHA_AVISO}. Se elaboró con base en la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.`,
    ],
  },
];
