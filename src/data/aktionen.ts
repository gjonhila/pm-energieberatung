import { db, getMeta, setMeta } from './db';
import { aendereViele, neueId, lege } from './store';
import { startVorlagen } from '../model/vorlagen';
import type { Gebaeudeart, Projekt, Vorhaben, Vorlage } from '../model/types';
import { heute } from '../model/fristen';

/** Beim ersten Start die Startvorlagen anlegen (einmal je Gerät, gleiche ids auf allen Geräten). */
export async function vorlagenAnlegenFallsLeer() {
  if (await getMeta('vorlagenAngelegt', false)) return;
  if ((await db.vorlagen.count()) === 0) {
    await aendereViele(startVorlagen().map(({ id, ...p }) => ({ t: 'vorlagen' as const, id, p: p as any })));
  }
  await setMeta('vorlagenAngelegt', true);
}

/**
 * Nächste Projektnummer im Format JJMMNN (z. B. 261201 = Dezember 2026, Projekt 01 des Monats).
 * Zählt je Monat; ab dem 100. Projekt im Monat wird dreistellig weitergezählt (2612100).
 */
export async function naechsteNummer(datum = new Date()): Promise<string> {
  const praefix = String(datum.getFullYear() % 100).padStart(2, '0') + String(datum.getMonth() + 1).padStart(2, '0');
  const alle = await db.projekte.toArray();
  const max = alle
    .map((p) => p.nummer ?? '')
    .filter((n) => n.startsWith(praefix) && /^\d+$/.test(n) && n.length >= 6)
    .map((n) => Number(n.slice(4)))
    .reduce((a, b) => Math.max(a, b), 0);
  return praefix + String(max + 1).padStart(2, '0');
}

export interface NeuesProjekt {
  vorlage: Vorlage;
  titel: string;
  nummer: string;
  start: string;
  kontaktId?: string;
  vorhaben?: Vorhaben;
  gebaeudeart?: Gebaeudeart;
  gebaeude?: Projekt['gebaeude'];
  /** Indizes der gewählten optionalen Pakete bzw. "p.a" für optionale Aufgaben. */
  optionalAn: Set<string>;
  ordner?: string;
}

export async function projektAusVorlage(n: NeuesProjekt): Promise<string> {
  const projektId = neueId();
  const aend: Array<{ t: any; id: string; p: Record<string, unknown> }> = [];
  const projekt: Omit<Projekt, 'id'> = {
    nummer: n.nummer,
    titel: n.titel,
    status: 'aktiv',
    vorlageId: n.vorlage.id,
    vorlageName: n.vorlage.name,
    leistungsart: n.vorlage.leistungsart,
    vorhaben: n.vorhaben,
    gebaeudeart: n.gebaeudeart,
    rechtsgrundlage: n.vorlage.rechtsgrundlage,
    kontaktId: n.kontaktId,
    gebaeude: n.gebaeude,
    bezugsdaten: { S: n.start },
    ordner: n.ordner,
    angelegt: heute(),
  };
  aend.push({ t: 'projekte', id: projektId, p: projekt as any });
  n.vorlage.pakete.forEach((vp, pi) => {
    const paketId = neueId();
    const paketAn = !vp.optional || n.optionalAn.has(`${pi}`);
    aend.push({
      t: 'pakete',
      id: paketId,
      p: { projektId, pos: pi, titel: vp.paket, frist: vp.frist, art: vp.art, optional: vp.optional, aktiv: paketAn },
    });
    vp.aufgaben.forEach((va, ai) => {
      aend.push({
        t: 'aufgaben',
        id: neueId(),
        p: {
          projektId,
          paketId,
          pos: ai,
          text: va.text,
          hinweis: va.hinweis,
          optional: !!va.optional,
          aktiv: !va.optional || n.optionalAn.has(`${pi}.${ai}`),
          kunde: !!va.kunde,
        },
      });
    });
  });
  await aendereViele(aend);
  return projektId;
}

export async function neuerKontakt(name: string): Promise<string> {
  return lege('kontakte', { name });
}

/** Vollständige Sicherung aller Daten als JSON (unabhängig vom Sync). */
export async function sicherungErstellen() {
  return {
    format: 'pm-sicherung',
    version: 1,
    erstellt: new Date().toISOString(),
    projekte: await db.projekte.toArray(),
    pakete: await db.pakete.toArray(),
    aufgaben: await db.aufgaben.toArray(),
    kontakte: await db.kontakte.toArray(),
    foerderungen: await db.foerderungen.toArray(),
    vorlagen: await db.vorlagen.toArray(),
  };
}

export function herunterladen(dateiname: string, inhalt: string, typ = 'application/json') {
  const url = URL.createObjectURL(new Blob([inhalt], { type: typ }));
  const a = document.createElement('a');
  a.href = url;
  a.download = dateiname;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
