import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';

/**
 * La configuración web de Firebase sale del archivo .env.
 * Esta llave no es secreta por diseño: la protección real son las reglas de Firestore.
 */
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const firebaseConfigurado = Boolean(config.apiKey && config.projectId && config.appId);
export const analyticsConfigurado = firebaseConfigurado && Boolean(config.measurementId);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

export function obtenerApp(): FirebaseApp {
  app ??= initializeApp(config);
  return app;
}

/** Firestore con caché persistente: se puede ver y guardar sin internet y se sincroniza al volver la señal. */
export function obtenerFirestore(): Firestore {
  db ??= initializeFirestore(obtenerApp(), {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  return db;
}

/**
 * Sin conexión, Firestore guarda el cambio en la caché pero la promesa no termina hasta que hay señal.
 * Si el servidor no contesta pronto, se da por guardado localmente y la interfaz sigue.
 * Si el servidor sí contesta con error (por ejemplo, reglas), el error llega aquí.
 */
export function escribir(operacion: Promise<unknown>, esperaMs = 3000): Promise<void> {
  return Promise.race([
    operacion.then(() => undefined),
    new Promise<void>((resolver) => setTimeout(resolver, esperaMs)),
  ]);
}
