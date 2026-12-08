import { Capacitor } from '@capacitor/core';
import { AuthService, type ServicioAuth } from '../application/AuthService';
import { EspaciosService, MedicionesService } from '../application/CatalogoService';
import type { Espacio } from '../domain/espacio';
import type { Medicion } from '../domain/medicion';
import type { Analitica, CatalogoRepository, MedidorAR } from '../domain/puertos';
import { ArCoreMedidor } from './ArCoreMedidor';
import { LocalStorageCatalogoRepository } from './LocalStorageCatalogoRepository';
import { LocalStorageUsuarioRepository } from './LocalStorageUsuarioRepository';
import { Pbkdf2Hasher } from './Pbkdf2Hasher';
import { PreferencesSesionRepository } from './PreferencesSesionRepository';
import { PwnedPasswordsVerificador } from './PwnedPasswordsVerificador';
import { SqliteUsuarioRepository } from './SqliteUsuarioRepository';
import { analyticsConfigurado, firebaseConfigurado, obtenerFirestore } from './firebase/config';
import { FirebaseAuthService } from './firebase/FirebaseAuthService';
import { FirestoreCatalogoRepository } from './firebase/FirestoreCatalogoRepository';
import { AnaliticaApagada, FirebaseAnalitica } from './firebase/FirebaseAnalitica';

export interface Servicios {
  auth: ServicioAuth;
  mediciones: MedicionesService;
  espacios: EspaciosService;
  analitica: Analitica;
  medidorAR: MedidorAR;
}

/**
 * Composition root: el único lugar donde se decide qué implementación se usa.
 * - Con el archivo .env de Firebase: Authentication + Firestore + Analytics (nube).
 * - Sin .env: modo local (SQLite en el celular, localStorage en el navegador), útil para probar sin internet.
 */
export function crearServicios(): Servicios {
  const filtraciones = new PwnedPasswordsVerificador();
  const analitica = analyticsConfigurado ? new FirebaseAnalitica() : new AnaliticaApagada();

  let repoMediciones: CatalogoRepository<Medicion>;
  let repoEspacios: CatalogoRepository<Espacio>;
  let auth: ServicioAuth;

  const borrarCatalogos = async (uid: string) => {
    await repoMediciones.eliminarTodo(uid);
    await repoEspacios.eliminarTodo(uid);
  };

  if (firebaseConfigurado) {
    const db = obtenerFirestore();
    repoMediciones = new FirestoreCatalogoRepository<Medicion>(db, 'mediciones');
    repoEspacios = new FirestoreCatalogoRepository<Espacio>(db, 'espacios');
    auth = new FirebaseAuthService(db, filtraciones, borrarCatalogos);
  } else {
    repoMediciones = new LocalStorageCatalogoRepository<Medicion>('mediciones');
    repoEspacios = new LocalStorageCatalogoRepository<Espacio>('espacios');
    const usuarios = Capacitor.isNativePlatform() ? new SqliteUsuarioRepository() : new LocalStorageUsuarioRepository();
    auth = new AuthService(
      usuarios,
      new PreferencesSesionRepository(),
      new Pbkdf2Hasher(),
      undefined,
      undefined,
      filtraciones,
      borrarCatalogos,
    );
  }

  return {
    auth,
    mediciones: new MedicionesService(repoMediciones, analitica),
    espacios: new EspaciosService(repoEspacios, analitica),
    analitica,
    medidorAR: new ArCoreMedidor(),
  };
}
