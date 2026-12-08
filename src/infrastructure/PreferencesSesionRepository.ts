import { Preferences } from '@capacitor/preferences';
import type { SesionRepository } from '../domain/puertos';

const CLAVE = 'visorar.sesion';

/** Solo guarda el id del usuario, nunca la contraseña ni el hash. */
export class PreferencesSesionRepository implements SesionRepository {
  async obtenerUsuarioId() {
    return (await Preferences.get({ key: CLAVE })).value;
  }

  async guardar(usuarioId: string) {
    await Preferences.set({ key: CLAVE, value: usuarioId });
  }

  async limpiar() {
    await Preferences.remove({ key: CLAVE });
  }
}