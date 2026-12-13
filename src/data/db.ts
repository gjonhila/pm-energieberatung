import Dexie, { type Table } from 'dexie';
import type { Aufgabe, Base, Foerderung, Kontakt, Paket, Projekt, TableName, Vorlage } from '../model/types';

export interface Op {
  seq?: number;
  /** Tabelle */
  t: TableName;
  /** Datensatz-id */
  id: string;
  /** geänderte Felder */
  p: Record<string, unknown>;
  /** HLC-Zeitstempel */
  ts: string;
}

export interface Meta {
  key: string;
  value: any;
}

export class PmDb extends Dexie {
  projekte!: Table<Projekt, string>;
  pakete!: Table<Paket, string>;
  aufgaben!: Table<Aufgabe, string>;
  kontakte!: Table<Kontakt, string>;
  foerderungen!: Table<Foerderung, string>;
  vorlagen!: Table<Vorlage & Base, string>;
  ops!: Table<Op, number>;
  meta!: Table<Meta, string>;

  constructor(name = 'pm-energieberatung') {
    super(name);
    this.version(1).stores({
      projekte: 'id, status, nummer',
      pakete: 'id, projektId',
      aufgaben: 'id, projektId, paketId',
      kontakte: 'id, name',
      foerderungen: 'id, projektId',
      vorlagen: 'id',
      ops: '++seq',
      meta: 'key',
    });
  }
}

export let db = new PmDb();

/** Nur für Tests. */
export function setzeDb(neu: PmDb) {
  db = neu;
}

export async function getMeta<T = any>(key: string, fallback?: T): Promise<T> {
  const m = await db.meta.get(key);
  return (m?.value ?? fallback) as T;
}

export async function setMeta(key: string, value: any) {
  await db.meta.put({ key, value });
}
