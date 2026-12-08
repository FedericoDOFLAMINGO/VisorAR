import { describe, expect, it, vi } from 'vitest';
import { AuthService, MENSAJE_CREDENCIALES } from '../application/AuthService';
import { VERSION_AVISO } from '../domain/aviso';
import { necesitaConsentimiento, type Usuario } from '../domain/Usuario';
import type { PasswordHasher, SesionRepository, VerificadorFiltraciones } from '../domain/puertos';
import { PwnedPasswordsVerificador } from '../infrastructure/PwnedPasswordsVerificador';
import { LocalStorageUsuarioRepository } from '../infrastructure/LocalStorageUsuarioRepository';
import { StorageMemoria } from './memoria';

// SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
const RESPUESTA_API = '1E4C9B93F3F0682250B6CF8331B7EE68FD8:9659365\r\n0018A45C4D1DEF81644B54AB7F969B88D65:0\r\n';

describe('Pwned Passwords (k-anonimato)', () => {
  it('manda solo 5 caracteres del hash y cuenta las veces', async () => {
    const http = vi.fn(async () => new Response(RESPUESTA_API));
    const veces = await new PwnedPasswordsVerificador(http as unknown as typeof fetch).vecesFiltrada('password');
    expect(veces).toBe(9659365);
    expect(http).toHaveBeenCalledWith('https://api.pwnedpasswords.com/range/5BAA6', expect.anything());
  });

  it('regresa 0 si no está en la lista', async () => {
    const http = vi.fn(async () => new Response(RESPUESTA_API));
    expect(await new PwnedPasswordsVerificador(http as unknown as typeof fetch).vecesFiltrada('Otra-Clave-Muy-Rara-91')).toBe(0);
  });

  it('regresa null si la API falla, para no bloquear el registro', async () => {
    const http = vi.fn(async () => { throw new Error('sin red'); });
    expect(await new PwnedPasswordsVerificador(http as unknown as typeof fetch).vecesFiltrada('x')).toBeNull();
  });
});

const hasher: PasswordHasher = {
  hash: async (c) => `h:${c}`,
  verificar: async (c, h) => h === `h:${c}`,
};

function sesionMemoria(): SesionRepository {
  let id: string | null = null;
  return { obtenerUsuarioId: async () => id, guardar: async (v) => { id = v; }, limpiar: async () => { id = null; } };
}

function crearAuth(filtraciones?: VerificadorFiltraciones, borrarDatos = vi.fn(async () => {})) {
  globalThis.localStorage = new StorageMemoria();
  const repo = new LocalStorageUsuarioRepository();
  const auth = new AuthService(repo, sesionMemoria(), hasher, () => new Date('2026-11-02T10:00:00Z'), () => 'u1', filtraciones, borrarDatos);
  return { auth, repo, borrarDatos };
}

const datos = {
  nombre: 'Fer Ledesma', correo: 'Fer@Correo.com', contrasena: 'Segura123', confirmacion: 'Segura123',
  aceptaAviso: true, finalidadesSecundarias: false,
};

describe('registro, login y consentimiento (modo local)', () => {
  it('bloquea una contraseña filtrada', async () => {
    const { auth } = crearAuth({ vecesFiltrada: async () => 12 });
    const r = await auth.registrar(datos);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.contrasena).toMatch(/12 veces/);
  });

  it('registra con el aviso vigente si la API no responde', async () => {
    const { auth } = crearAuth({ vecesFiltrada: async () => null });
    const r = await auth.registrar(datos);
    expect(r.ok && r.usuario.consentimiento?.versionAviso).toBe(VERSION_AVISO);
  });

  it('login correcto e incorrecto', async () => {
    const { auth } = crearAuth();
    await auth.registrar(datos);
    expect((await auth.iniciarSesion('fer@correo.com', 'Mala1234')).ok).toBe(false);
    const malo = await auth.iniciarSesion('nadie@correo.com', 'Segura123');
    expect(!malo.ok && malo.mensaje).toBe(MENSAJE_CREDENCIALES);
    expect((await auth.iniciarSesion(' FER@correo.com ', 'Segura123')).ok).toBe(true);
  });

  it('pide aceptar otra vez si aceptó la versión 1.0', async () => {
    const { auth, repo } = crearAuth();
    const viejo: Usuario = {
      id: 'u1', nombre: 'Fer', correo: 'fer@correo.com', passwordHash: 'h:Segura123', creadoEn: '2026-10-17T00:00:00Z',
      consentimiento: { versionAviso: '1.0', aceptadoEn: '2026-10-17T00:00:00Z', finalidadesSecundarias: true },
    };
    await repo.guardar(viejo);
    const r = await auth.iniciarSesion('fer@correo.com', 'Segura123');
    if (!r.ok) throw new Error('no entró');
    expect(necesitaConsentimiento(r.usuario, VERSION_AVISO)).toBe(true);

    const u = await auth.aceptarAviso('u1', false);
    expect(u && necesitaConsentimiento(u, VERSION_AVISO)).toBe(false);
    expect(u?.consentimiento).toEqual({ versionAviso: VERSION_AVISO, aceptadoEn: '2026-11-02T10:00:00.000Z', finalidadesSecundarias: false });
  });

  it('eliminar cuenta borra también mediciones y espacios', async () => {
    const { auth, repo, borrarDatos } = crearAuth();
    await auth.registrar(datos);
    await auth.iniciarSesion('fer@correo.com', 'Segura123');
    expect((await auth.eliminarCuenta('u1')).ok).toBe(true);
    expect(borrarDatos).toHaveBeenCalledWith('u1');
    expect(await repo.buscarPorId('u1')).toBeNull();
    expect(await auth.usuarioActual()).toBeNull();
  });
});
