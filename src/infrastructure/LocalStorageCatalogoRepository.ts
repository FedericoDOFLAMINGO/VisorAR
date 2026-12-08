import type { CatalogoRepository } from '../domain/puertos';

/**
 * Modo local (sin Firebase configurado): guarda el catálogo de cada usuario en localStorage.
 * La clave lleva el id del usuario, así cada quien solo ve lo suyo.
 */
export class LocalStorageCatalogoRepository<T extends { id: string }> implements CatalogoRepository<T> {
  constructor(private readonly coleccion: string, private readonly almacen: Storage = localStorage) {}

  private clave(uid: string) {
    return `visorar.${uid}.${this.coleccion}`;
  }

  private leer(uid: string): T[] {
    try {
      return JSON.parse(this.almacen.getItem(this.clave(uid)) ?? '[]') as T[];
    } catch {
      return [];
    }
  }

  private escribir(uid: string, items: T[]) {
    this.almacen.setItem(this.clave(uid), JSON.stringify(items));
  }

  async listar(uid: string) {
    return this.leer(uid);
  }

  async obtener(uid: string, id: string) {
    return this.leer(uid).find((i) => i.id === id) ?? null;
  }

  async guardar(uid: string, item: T) {
    const items = this.leer(uid);
    const i = items.findIndex((x) => x.id === item.id);
    if (i >= 0) items[i] = item;
    else items.push(item);
    this.escribir(uid, items);
  }

  async eliminar(uid: string, id: string) {
    this.escribir(uid, this.leer(uid).filter((i) => i.id !== id));
  }

  async eliminarTodo(uid: string) {
    this.almacen.removeItem(this.clave(uid));
  }
}
