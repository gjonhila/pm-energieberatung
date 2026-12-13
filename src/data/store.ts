import { db, getMeta, setMeta, type Op } from './db';
import { empfange, jetzt, setzeGeraet } from './hlc';
import type { Base, TableName } from '../model/types';

export function neueId(): string {
  return crypto.randomUUID();
}

let geraetId: string | null = null;

/** Nur für Tests: Gerätewechsel simulieren. */
export function __reset() {
  geraetId = null;
}

export async function initGeraet(): Promise<string> {
  if (geraetId) return geraetId;
  let id = await getMeta<string>('geraetId');
  if (!id) {
    id = neueId().slice(0, 8);
    await setMeta('geraetId', id);
  }
  geraetId = id;
  setzeGeraet(id);
  return id;
}

const ALLE = ['projekte', 'pakete', 'aufgaben', 'kontakte', 'foerderungen', 'vorlagen', 'ops'] as const;

/**
 * Lokale Änderung: schreibt die Felder in den Datensatz, merkt je Feld den Zeitstempel
 * und legt eine Op für das Änderungsprotokoll an. Mehrere Änderungen in einem Aufruf von
 * `aendereViele` laufen in einer Transaktion.
 */
export async function aendere<T = Record<string, unknown>>(t: TableName, id: string, patch: Partial<T>): Promise<void> {
  await aendereViele([{ t, id, p: patch as Record<string, unknown> }]);
}

export async function aendereViele(aenderungen: Array<{ t: TableName; id: string; p: Record<string, unknown> }>) {
  await initGeraet();
  await db.transaction('rw', ALLE as any, async () => {
    for (const a of aenderungen) {
      const ts = jetzt();
      const tabelle = (db as any)[a.t];
      const alt = ((await tabelle.get(a.id)) ?? { id: a.id }) as Base & Record<string, unknown>;
      const v = { ...(alt._v ?? {}) };
      for (const k of Object.keys(a.p)) v[k] = ts;
      await tabelle.put({ ...alt, ...a.p, id: a.id, _v: v });
      await db.ops.add({ t: a.t, id: a.id, p: a.p, ts });
    }
  });
}

export async function lege<T = Record<string, unknown>>(t: TableName, obj: Omit<T, 'id' | '_v'> & { id?: string }): Promise<string> {
  const id = obj.id ?? neueId();
  const { id: _x, ...rest } = obj as any;
  await aendere(t, id, rest);
  return id;
}

export async function loesche(t: TableName, id: string) {
  await aendere(t, id, { geloescht: true } as any);
}

/**
 * Fremde Ops einspielen (aus Änderungsdateien anderer Geräte).
 * Zusammenführung je Feld: der jüngere Zeitstempel gewinnt (last writer wins).
 */
export async function spieleEin(ops: Op[]): Promise<number> {
  let geaendert = 0;
  await db.transaction('rw', ALLE as any, async () => {
    for (const op of ops) {
      empfange(op.ts);
      const tabelle = (db as any)[op.t];
      if (!tabelle) continue;
      const alt = ((await tabelle.get(op.id)) ?? { id: op.id }) as Base & Record<string, unknown>;
      const v = { ...(alt._v ?? {}) };
      const neu: Record<string, unknown> = {};
      for (const [k, wert] of Object.entries(op.p)) {
        if (!v[k] || op.ts > v[k]) {
          neu[k] = wert;
          v[k] = op.ts;
        }
      }
      if (Object.keys(neu).length) {
        await tabelle.put({ ...alt, ...neu, id: op.id, _v: v });
        geaendert++;
      }
    }
  });
  return geaendert;
}
