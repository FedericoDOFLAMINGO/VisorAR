import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import type { Consentimiento, Usuario } from '../domain/Usuario';
import type { UsuarioRepository } from '../domain/puertos';

const NOMBRE_BD = 'visorar';

const TABLA_USUARIOS = `
CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY NOT NULL,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  version_aviso TEXT NOT NULL,
  consentimiento_en TEXT NOT NULL,
  finalidades_secundarias INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL
);`;

interface FilaUsuario {
  id: string;
  nombre: string;
  correo: string;
  password_hash: string;
  version_aviso: string;
  consentimiento_en: string;
  finalidades_secundarias: number;
  creado_en: string;
}

function aUsuario(f: FilaUsuario): Usuario {
  return {
    id: f.id,
    nombre: f.nombre,
    correo: f.correo,
    passwordHash: f.password_hash,
    consentimiento: {
      versionAviso: f.version_aviso,
      aceptadoEn: f.consentimiento_en,
      finalidadesSecundarias: f.finalidades_secundarias === 1,
    },
    creadoEn: f.creado_en,
  };
}

/** Base de datos local visorar.db, en el almacenamiento privado de la app. */
export class SqliteUsuarioRepository implements UsuarioRepository {
  private conexion: Promise<SQLiteDBConnection> | null = null;

  private obtenerConexion(): Promise<SQLiteDBConnection> {
    this.conexion ??= this.abrir();
    return this.conexion;
  }

  private async abrir(): Promise<SQLiteDBConnection> {
    const sqlite = new SQLiteConnection(CapacitorSQLite);
    const consistente = (await sqlite.checkConnectionsConsistency()).result;
    const existe = (await sqlite.isConnection(NOMBRE_BD, false)).result;
    const db =
      consistente && existe
        ? await sqlite.retrieveConnection(NOMBRE_BD, false)
        : await sqlite.createConnection(NOMBRE_BD, false, 'no-encryption', 1, false);
    await db.open();
    await db.execute(TABLA_USUARIOS);
    return db;
  }

  private async uno(sql: string, valores: unknown[]): Promise<Usuario | null> {
    const db = await this.obtenerConexion();
    const res = await db.query(sql, valores);
    const fila = res.values?.[0] as FilaUsuario | undefined;
    return fila ? aUsuario(fila) : null;
  }

  buscarPorCorreo(correo: string) {
    return this.uno('SELECT * FROM usuarios WHERE correo = ?;', [correo]);
  }

  buscarPorId(id: string) {
    return this.uno('SELECT * FROM usuarios WHERE id = ?;', [id]);
  }

  async guardar(u: Usuario) {
    const db = await this.obtenerConexion();
    await db.run(
      `INSERT OR REPLACE INTO usuarios
        (id, nombre, correo, password_hash, version_aviso, consentimiento_en, finalidades_secundarias, creado_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        u.id,
        u.nombre,
        u.correo,
        u.passwordHash,
        u.consentimiento.versionAviso,
        u.consentimiento.aceptadoEn,
        u.consentimiento.finalidadesSecundarias ? 1 : 0,
        u.creadoEn,
      ],
    );
  }

  async actualizarConsentimiento(id: string, c: Consentimiento) {
    const db = await this.obtenerConexion();
    await db.run(
      'UPDATE usuarios SET version_aviso = ?, consentimiento_en = ?, finalidades_secundarias = ? WHERE id = ?;',
      [c.versionAviso, c.aceptadoEn, c.finalidadesSecundarias ? 1 : 0, id],
    );
  }

  async eliminar(id: string) {
    const db = await this.obtenerConexion();
    await db.run('DELETE FROM usuarios WHERE id = ?;', [id]);
  }
}