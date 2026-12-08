import { leerCentimetros, normalizarTexto, validarMedicion, type DatosMedicion, type ErroresMedicion, type Medicion } from '../domain/medicion';
import { leerMedidas, validarMedidas, type Caja, type DatosMedidas, type ErroresMedidas, type Espacio } from '../domain/espacio';
import type { Analitica, EspacioRepository, MedicionRepository } from '../domain/puertos';

export type Resultado<T, E> = { ok: true; valor: T } | { ok: false; errores: E };

const ordenarPorFecha = <T extends { actualizadaEn?: string; actualizadoEn?: string }>(a: T, b: T) =>
  (b.actualizadaEn ?? b.actualizadoEn ?? '').localeCompare(a.actualizadaEn ?? a.actualizadoEn ?? '');

/** Casos de uso del catálogo de mediciones. */
export class MedicionesService {
  constructor(
    private readonly repo: MedicionRepository,
    private readonly analitica: Analitica,
    private readonly ahora: () => Date = () => new Date(),
    private readonly nuevoId: () => string = () => crypto.randomUUID(),
  ) {}

  async listar(uid: string): Promise<Medicion[]> {
    return (await this.repo.listar(uid)).sort(ordenarPorFecha);
  }

  obtener(uid: string, id: string) {
    return this.repo.obtener(uid, id);
  }

  /** Crea una medición nueva o, si se manda id, actualiza la existente. */
  async guardar(uid: string, datos: DatosMedicion, id?: string): Promise<Resultado<Medicion, ErroresMedicion>> {
    const errores = validarMedicion(datos);
    if (Object.keys(errores).length > 0) return { ok: false, errores };

    const momento = this.ahora().toISOString();
    const anterior = id ? await this.repo.obtener(uid, id) : null;
    const medicion: Medicion = {
      id: anterior?.id ?? this.nuevoId(),
      nombre: normalizarTexto(datos.nombre),
      distanciaCm: leerCentimetros(datos.distanciaCm),
      origen: datos.origen,
      nota: datos.nota.trim(),
      creadaEn: anterior?.creadaEn ?? momento,
      actualizadaEn: momento,
    };
    await this.repo.guardar(uid, medicion);
    this.analitica.evento(anterior ? 'medicion_editada' : 'medicion_guardada', { origen: medicion.origen });
    return { ok: true, valor: medicion };
  }

  async eliminar(uid: string, id: string): Promise<void> {
    await this.repo.eliminar(uid, id);
    this.analitica.evento('medicion_eliminada');
  }
}

/** Casos de uso del catálogo de espacios y sus cajas. */
export class EspaciosService {
  constructor(
    private readonly repo: EspacioRepository,
    private readonly analitica: Analitica,
    private readonly ahora: () => Date = () => new Date(),
    private readonly nuevoId: () => string = () => crypto.randomUUID(),
  ) {}

  async listar(uid: string): Promise<Espacio[]> {
    return (await this.repo.listar(uid)).sort(ordenarPorFecha);
  }

  obtener(uid: string, id: string) {
    return this.repo.obtener(uid, id);
  }

  async guardar(uid: string, datos: DatosMedidas, id?: string): Promise<Resultado<Espacio, ErroresMedidas>> {
    const errores = validarMedidas(datos);
    if (Object.keys(errores).length > 0) return { ok: false, errores };

    const momento = this.ahora().toISOString();
    const anterior = id ? await this.repo.obtener(uid, id) : null;
    const espacio: Espacio = {
      id: anterior?.id ?? this.nuevoId(),
      ...leerMedidas(datos),
      cajas: anterior?.cajas ?? [],
      creadoEn: anterior?.creadoEn ?? momento,
      actualizadoEn: momento,
    };
    await this.repo.guardar(uid, espacio);
    this.analitica.evento(anterior ? 'espacio_editado' : 'espacio_guardado');
    return { ok: true, valor: espacio };
  }

  async eliminar(uid: string, id: string): Promise<void> {
    await this.repo.eliminar(uid, id);
    this.analitica.evento('espacio_eliminado');
  }

  /** Agrega una caja al espacio o actualiza la que tenga ese id. */
  async guardarCaja(
    uid: string,
    espacioId: string,
    datos: DatosMedidas,
    cajaId?: string,
  ): Promise<Resultado<Espacio, ErroresMedidas>> {
    const errores = validarMedidas(datos);
    if (Object.keys(errores).length > 0) return { ok: false, errores };

    const espacio = await this.repo.obtener(uid, espacioId);
    if (!espacio) return { ok: false, errores: { nombre: 'El espacio ya no existe.' } };

    const existe = cajaId ? espacio.cajas.some((c) => c.id === cajaId) : false;
    const caja: Caja = { id: existe && cajaId ? cajaId : this.nuevoId(), ...leerMedidas(datos) };
    const cajas = existe ? espacio.cajas.map((c) => (c.id === caja.id ? caja : c)) : [...espacio.cajas, caja];
    const actualizado: Espacio = { ...espacio, cajas, actualizadoEn: this.ahora().toISOString() };
    await this.repo.guardar(uid, actualizado);
    this.analitica.evento(existe ? 'caja_editada' : 'caja_agregada');
    return { ok: true, valor: actualizado };
  }

  async eliminarCaja(uid: string, espacioId: string, cajaId: string): Promise<Espacio | null> {
    const espacio = await this.repo.obtener(uid, espacioId);
    if (!espacio) return null;
    const actualizado: Espacio = {
      ...espacio,
      cajas: espacio.cajas.filter((c) => c.id !== cajaId),
      actualizadoEn: this.ahora().toISOString(),
    };
    await this.repo.guardar(uid, actualizado);
    this.analitica.evento('caja_eliminada');
    return actualizado;
  }
}
