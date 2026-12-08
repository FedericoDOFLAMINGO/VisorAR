import { initializeAnalytics, isSupported, logEvent, setAnalyticsCollectionEnabled, type Analytics } from 'firebase/analytics';
import type { Analitica } from '../../domain/puertos';
import { obtenerApp } from './config';

/**
 * Servicio en la nube: Firebase Analytics.
 * No se inicia hasta que el usuario activa "Estadísticas anónimas de uso".
 * Los eventos solo llevan el nombre de la acción, nunca nombre ni correo.
 */
export class FirebaseAnalitica implements Analitica {
  private analytics: Promise<Analytics | null> | null = null;
  private activo = false;

  private iniciar(): Promise<Analytics | null> {
    this.analytics ??= isSupported()
      .then((ok) => (ok ? initializeAnalytics(obtenerApp(), { config: { send_page_view: false } }) : null))
      .catch(() => null);
    return this.analytics;
  }

  activar(activo: boolean): void {
    this.activo = activo;
    if (!activo && !this.analytics) return; // nunca se encendió: no hay nada que apagar
    void this.iniciar().then((a) => a && setAnalyticsCollectionEnabled(a, activo));
  }

  evento(nombre: string, parametros?: Record<string, string | number>): void {
    if (!this.activo) return;
    void this.iniciar().then((a) => a && logEvent(a, nombre, parametros));
  }
}

/** Cuando no hay Firebase o no hay consentimiento: no manda nada. */
export class AnaliticaApagada implements Analitica {
  activar(): void {}
  evento(): void {}
}
