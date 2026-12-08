import { describe, expect, it, vi } from 'vitest';
import { cabeCaja, ocupacionPiso, validarMedidas, type Espacio } from '../domain/espacio';
import { formatoCm, leerCentimetros, validarMedicion, type Medicion } from '../domain/medicion';
import { EspaciosService, MedicionesService } from '../application/CatalogoService';
import { LocalStorageCatalogoRepository } from '../infrastructure/LocalStorageCatalogoRepository';
import { StorageMemoria } from './memoria';

const analitica = { activar: vi.fn(), evento: vi.fn() };
let n = 0;
const id = () => `id-${++n}`;
const reloj = () => new Date('2026-11-02T12:00:00Z');

describe('validación de mediciones', () => {
  it('acepta coma o punto decimal', () => {
    expect(leerCentimetros('120,5')).toBe(120.5);
    expect(leerCentimetros('120.55')).toBe(120.6);
    expect(Number.isNaN(leerCentimetros('12a'))).toBe(true);
  });

  it('pide nombre y distancia válida', () => {
    const e = validarMedicion({ nombre: ' ', distanciaCm: '0', nota: '', origen: 'manual' });
    expect(e.nombre).toBeDefined();
    expect(e.distanciaCm).toMatch(/al menos/);
    expect(validarMedicion({ nombre: 'Pared', distanciaCm: '250', nota: '', origen: 'ar' })).toEqual({});
  });

  it('rechaza más de 100 m', () => {
    expect(validarMedicion({ nombre: 'Patio', distanciaCm: '10001', nota: '', origen: 'manual' }).distanciaCm).toMatch(/máximo/);
  });

  it('formatea en cm o m', () => {
    expect(formatoCm(85)).toBe('85 cm');
    expect(formatoCm(250)).toBe('2.5 m');
  });
});

describe('¿cabe la caja?', () => {
  const cuarto = { anchoCm: 300, largoCm: 200, altoCm: 250 };

  it('cabe derecha', () => {
    expect(cabeCaja(cuarto, { anchoCm: 180, largoCm: 90, altoCm: 80 })).toEqual({ cabe: true, girada: false });
  });

  it('cabe solo girada', () => {
    expect(cabeCaja(cuarto, { anchoCm: 150, largoCm: 280, altoCm: 80 })).toEqual({ cabe: true, girada: true });
  });

  it('no cabe por alto y explica cuánto sobra', () => {
    const r = cabeCaja(cuarto, { anchoCm: 50, largoCm: 50, altoCm: 260 });
    expect(r.cabe).toBe(false);
    expect(r.motivo).toBe('Sobran 10 cm de alto.');
  });

  it('no cabe por ancho', () => {
    expect(cabeCaja(cuarto, { anchoCm: 320, largoCm: 250, altoCm: 100 }).cabe).toBe(false);
  });

  it('calcula el piso ocupado', () => {
    const e = { ...cuarto, cajas: [{ id: 'a', nombre: 'Cama', anchoCm: 150, largoCm: 200, altoCm: 50 }] } as Espacio;
    expect(ocupacionPiso(e)).toBe(50);
  });

  it('valida las tres medidas', () => {
    const e = validarMedidas({ nombre: 'Sala', anchoCm: '', largoCm: 'x', altoCm: '250' });
    expect(Object.keys(e).sort()).toEqual(['anchoCm', 'largoCm']);
  });
});

describe('catálogo de mediciones', () => {
  const crear = () => new MedicionesService(new LocalStorageCatalogoRepository<Medicion>('mediciones', new StorageMemoria()), analitica, reloj, id);

  it('crea, edita y elimina', async () => {
    const s = crear();
    const r = await s.guardar('u1', { nombre: '  Pared   sala ', distanciaCm: '320,4', nota: '', origen: 'ar' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor).toMatchObject({ nombre: 'Pared sala', distanciaCm: 320.4, origen: 'ar' });

    await s.guardar('u1', { nombre: 'Pared sala', distanciaCm: '330', nota: 'corregida', origen: 'manual' }, r.valor.id);
    const lista = await s.listar('u1');
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ distanciaCm: 330, nota: 'corregida', creadaEn: r.valor.creadaEn });

    await s.eliminar('u1', r.valor.id);
    expect(await s.listar('u1')).toEqual([]);
  });

  it('cada usuario solo ve lo suyo', async () => {
    const s = crear();
    await s.guardar('u1', { nombre: 'Mía', distanciaCm: '10', nota: '', origen: 'manual' });
    expect(await s.listar('u2')).toEqual([]);
  });

  it('no guarda si el formulario tiene errores', async () => {
    const r = await crear().guardar('u1', { nombre: '', distanciaCm: '', nota: '', origen: 'manual' });
    expect(r.ok).toBe(false);
  });
});

describe('catálogo de espacios y cajas', () => {
  it('agrega, edita y quita cajas', async () => {
    const s = new EspaciosService(new LocalStorageCatalogoRepository<Espacio>('espacios', new StorageMemoria()), analitica, reloj, id);
    const e = await s.guardar('u1', { nombre: 'Recámara', anchoCm: '300', largoCm: '280', altoCm: '250' });
    if (!e.ok) throw new Error('no guardó');

    const conCaja = await s.guardarCaja('u1', e.valor.id, { nombre: 'Cama', anchoCm: '140', largoCm: '190', altoCm: '50' });
    if (!conCaja.ok) throw new Error('no guardó la caja');
    const cajaId = conCaja.valor.cajas[0].id;

    const editada = await s.guardarCaja('u1', e.valor.id, { nombre: 'Cama king', anchoCm: '200', largoCm: '200', altoCm: '50' }, cajaId);
    expect(editada.ok && editada.valor.cajas).toEqual([{ id: cajaId, nombre: 'Cama king', anchoCm: 200, largoCm: 200, altoCm: 50 }]);

    // Editar el espacio no borra sus cajas.
    await s.guardar('u1', { nombre: 'Recámara principal', anchoCm: '310', largoCm: '280', altoCm: '250' }, e.valor.id);
    expect((await s.obtener('u1', e.valor.id))?.cajas).toHaveLength(1);

    const sinCaja = await s.eliminarCaja('u1', e.valor.id, cajaId);
    expect(sinCaja?.cajas).toEqual([]);
    expect(analitica.evento).toHaveBeenCalledWith('caja_agregada');
  });
});
