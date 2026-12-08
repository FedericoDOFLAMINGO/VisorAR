import type { VerificadorFiltraciones } from '../domain/puertos';

const URL_API = 'https://api.pwnedpasswords.com/range/';
const TIEMPO_MAXIMO_MS = 5000;

async function sha1Hex(texto: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * API de terceros: Pwned Passwords (Have I Been Pwned), con k-anonimato.
 * Solo se mandan los primeros 5 caracteres del SHA-1; la comparación se hace en el celular.
 * Si la API no responde, regresa null y el registro sigue sin bloquearse.
 */
export class PwnedPasswordsVerificador implements VerificadorFiltraciones {
  constructor(private readonly http: typeof fetch = (...a) => fetch(...a)) {}

  async vecesFiltrada(contrasena: string): Promise<number | null> {
    try {
      const hash = await sha1Hex(contrasena);
      const prefijo = hash.slice(0, 5);
      const sufijo = hash.slice(5);

      const control = new AbortController();
      const temporizador = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);
      // Add-Padding hace que todas las respuestas pesen parecido, para que no se adivine nada por el tamaño.
      const res = await this.http(URL_API + prefijo, {
        headers: { 'Add-Padding': 'true' },
        signal: control.signal,
      }).finally(() => clearTimeout(temporizador));
      if (!res.ok) return null;

      for (const linea of (await res.text()).split('\n')) {
        const [suf, veces] = linea.trim().split(':');
        if (suf === sufijo) return Number(veces) || 0;
      }
      return 0;
    } catch {
      return null;
    }
  }
}
