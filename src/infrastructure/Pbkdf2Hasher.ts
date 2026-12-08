import type { PasswordHasher } from '../domain/puertos';

const ITERACIONES = 600_000; // recomendación de OWASP para PBKDF2-HMAC-SHA256
const LONGITUD_SAL = 16;
const LONGITUD_HASH = 32;
const PREFIJO = 'pbkdf2-sha256';

function aBase64(bytes: Uint8Array): string {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function deBase64(texto: string): Uint8Array {
  return Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
}

async function derivar(contrasena: string, sal: Uint8Array, iteraciones: number): Promise<Uint8Array> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(contrasena), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sal as BufferSource, iterations: iteraciones },
    material,
    LONGITUD_HASH * 8,
  );
  return new Uint8Array(bits);
}

function igualesEnTiempoConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diferencia = 0;
  for (let i = 0; i < a.length; i++) diferencia |= a[i] ^ b[i];
  return diferencia === 0;
}

/** Formato guardado: pbkdf2-sha256$iteraciones$sal(base64)$hash(base64) */
export class Pbkdf2Hasher implements PasswordHasher {
  async hash(contrasena: string): Promise<string> {
    const sal = crypto.getRandomValues(new Uint8Array(LONGITUD_SAL));
    const hash = await derivar(contrasena, sal, ITERACIONES);
    return [PREFIJO, ITERACIONES, aBase64(sal), aBase64(hash)].join('$');
  }

  async verificar(contrasena: string, almacenado: string): Promise<boolean> {
    const [prefijo, iter, sal, hash] = almacenado.split('$');
    const iteraciones = Number(iter);
    if (prefijo !== PREFIJO || !Number.isInteger(iteraciones) || !sal || !hash) return false;
    const calculado = await derivar(contrasena, deBase64(sal), iteraciones);
    return igualesEnTiempoConstante(calculado, deBase64(hash));
  }
}