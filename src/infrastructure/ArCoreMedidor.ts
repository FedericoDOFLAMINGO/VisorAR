import { Capacitor, registerPlugin } from '@capacitor/core';
import type { MedidorAR, ResultadoAR } from '../domain/puertos';

/** Contrato del plugin nativo (android/app/src/main/java/com/visorar/app/ar/ArMedidorPlugin.java). */
interface ArMedidorPlugin {
  verificar(): Promise<{ disponible: boolean; estado: string }>;
  medir(): Promise<{ distanciaCm: number }>;
}

const ArMedidor = registerPlugin<ArMedidorPlugin>('ArMedidor');

const MENSAJES: Record<string, string> = {
  SUPPORTED_INSTALLED: 'ARCore listo.',
  SUPPORTED_APK_TOO_OLD: 'Hay que actualizar Google Play Services para AR.',
  SUPPORTED_NOT_INSTALLED: 'Hay que instalar Google Play Services para AR (se pide al medir).',
  UNSUPPORTED_DEVICE_NOT_CAPABLE: 'Este celular no es compatible con ARCore.',
  UNKNOWN_CHECKING: 'Revisando compatibilidad con ARCore…',
  UNKNOWN_TIMED_OUT: 'No se pudo revisar la compatibilidad con ARCore.',
  UNKNOWN_ERROR: 'No se pudo revisar la compatibilidad con ARCore.',
};

/**
 * API de terceros: Google ARCore. En Android abre la pantalla nativa de medición;
 * en el navegador no hay ARCore y se usa la captura manual.
 */
export class ArCoreMedidor implements MedidorAR {
  async disponible() {
    if (Capacitor.getPlatform() !== 'android') {
      return { disponible: false, mensaje: 'La medición con AR solo funciona en la app de Android.' };
    }
    try {
      const { disponible, estado } = await ArMedidor.verificar();
      return { disponible, mensaje: MENSAJES[estado] ?? estado };
    } catch {
      return { disponible: false, mensaje: 'No se encontró el plugin de ARCore.' };
    }
  }

  async medir(): Promise<ResultadoAR> {
    try {
      const { distanciaCm } = await ArMedidor.medir();
      return { ok: true, distanciaCm };
    } catch (e) {
      const codigo = (e as { code?: string }).code;
      const mensaje = (e as { message?: string }).message;
      if (codigo === 'CANCELADO') return { ok: false, motivo: 'cancelado' };
      if (codigo === 'NO_COMPATIBLE') return { ok: false, motivo: 'no-compatible', mensaje };
      if (codigo === 'SIN_PERMISO') return { ok: false, motivo: 'sin-permiso', mensaje };
      return { ok: false, motivo: 'error', mensaje };
    }
  }
}
