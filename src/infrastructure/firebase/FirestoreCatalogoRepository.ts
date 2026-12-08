import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, writeBatch, type Firestore } from 'firebase/firestore';
import type { CatalogoRepository } from '../../domain/puertos';
import { escribir } from './config';

/**
 * Servicio en la nube: Cloud Firestore.
 * Ruta: users/{uid}/{coleccion}/{id}. Las reglas (firestore.rules) solo dejan entrar al dueño.
 */
export class FirestoreCatalogoRepository<T extends { id: string }> implements CatalogoRepository<T> {
  constructor(private readonly db: Firestore, private readonly coleccion: 'mediciones' | 'espacios') {}

  private col(uid: string) {
    return collection(this.db, 'users', uid, this.coleccion);
  }

  async listar(uid: string): Promise<T[]> {
    const snap = await getDocs(this.col(uid));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id }) as T);
  }

  async obtener(uid: string, id: string): Promise<T | null> {
    const snap = await getDoc(doc(this.col(uid), id));
    return snap.exists() ? ({ ...(snap.data() as Omit<T, 'id'>), id: snap.id } as T) : null;
  }

  async guardar(uid: string, item: T): Promise<void> {
    const { id, ...datos } = item;
    await escribir(setDoc(doc(this.col(uid), id), datos));
  }

  async eliminar(uid: string, id: string): Promise<void> {
    await escribir(deleteDoc(doc(this.col(uid), id)));
  }

  async eliminarTodo(uid: string): Promise<void> {
    const snap = await getDocs(this.col(uid));
    if (snap.empty) return;
    const lote = writeBatch(this.db);
    snap.docs.forEach((d) => lote.delete(d.ref));
    await lote.commit();
  }
}
