import type { Consentimiento, Usuario } from '../domain/Usuario';
import type { UsuarioRepository } from '../domain/puertos';

const CLAVE = 'visorar.usuarios';

/** Respaldo para el navegador (desarrollo y pruebas). En el celular se usa SQLite. */
export class LocalStorageUsuarioRepository implements UsuarioRepository {
  private leer(): Usuario[] {
    try {
      return JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as Usuario[];
    } catch {
      return [];
    }
  }

  private escribir(usuarios: Usuario[]): void {
    localStorage.setItem(CLAVE, JSON.stringify(usuarios));
  }

  async buscarPorCorreo(correo: string) {
    return this.leer().find((u) => u.correo === correo) ?? null;
  }

  async buscarPorId(id: string) {
    return this.leer().find((u) => u.id === id) ?? null;
  }

  async guardar(usuario: Usuario) {
    this.escribir([...this.leer().filter((u) => u.id !== usuario.id), usuario]);
  }

  async actualizarConsentimiento(id: string, consentimiento: Consentimiento) {
    this.escribir(this.leer().map((u) => (u.id === id ? { ...u, consentimiento } : u)));
  }

  async eliminar(id: string) {
    this.escribir(this.leer().filter((u) => u.id !== id));
  }
}