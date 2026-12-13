import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import type { Aufgabe, Foerderung, Kontakt, Paket, Projekt, Vorlage } from '../model/types';
import { aufgabeFaellig, paketFrist, type FristErgebnis } from '../model/fristen';

export interface Daten {
  projekte: Projekt[];
  pakete: Paket[];
  aufgaben: Aufgabe[];
  kontakte: Kontakt[];
  foerderungen: Foerderung[];
  vorlagen: Vorlage[];
}

const ohneGeloeschte = <T extends { geloescht?: boolean }>(a: T[]) => a.filter((x) => !x.geloescht);

/** Lädt alle Daten reaktiv. Für die Größenordnung eines Ingenieurbüros (Hunderte Projekte) ausreichend. */
export function useDaten(): Daten | undefined {
  return useLiveQuery(async () => ({
    projekte: ohneGeloeschte(await db.projekte.toArray()),
    pakete: ohneGeloeschte(await db.pakete.toArray()),
    aufgaben: ohneGeloeschte(await db.aufgaben.toArray()),
    kontakte: ohneGeloeschte(await db.kontakte.toArray()),
    foerderungen: ohneGeloeschte(await db.foerderungen.toArray()),
    vorlagen: ohneGeloeschte(await db.vorlagen.toArray()) as Vorlage[],
  }));
}

export interface PaketInfo {
  paket: Paket;
  frist: FristErgebnis;
  aufgaben: Aufgabe[];
  erledigt: boolean;
}

export interface ProjektInfo {
  projekt: Projekt;
  kontakt?: Kontakt;
  pakete: PaketInfo[];
  offen: number;
  gesamt: number;
  aktuellesPaket?: PaketInfo;
  naechsteFrist?: { datum: string; titel: string };
}

export function projektInfo(d: Daten, projekt: Projekt): ProjektInfo {
  const pakete = d.pakete
    .filter((p) => p.projektId === projekt.id && p.aktiv)
    .sort((a, b) => a.pos - b.pos)
    .map((paket) => {
      const aufgaben = d.aufgaben.filter((a) => a.paketId === paket.id && a.aktiv).sort((a, b) => a.pos - b.pos);
      return {
        paket,
        frist: paketFrist(paket, projekt),
        aufgaben,
        erledigt: aufgaben.length > 0 && aufgaben.every((a) => a.erledigtAm),
      };
    });
  const alle = pakete.flatMap((p) => p.aufgaben);
  const offenePakete = pakete.filter((p) => !p.erledigt);
  const fristen = offenePakete
    .filter((p) => p.paket.art === 'FRIST' && p.frist.datum)
    .sort((a, b) => a.frist.datum!.localeCompare(b.frist.datum!));
  return {
    projekt,
    kontakt: d.kontakte.find((k) => k.id === projekt.kontaktId),
    pakete,
    offen: alle.filter((a) => !a.erledigtAm).length,
    gesamt: alle.length,
    aktuellesPaket: offenePakete[0],
    naechsteFrist: fristen[0] ? { datum: fristen[0].frist.datum!, titel: fristen[0].paket.titel } : undefined,
  };
}

export interface OffeneAufgabe {
  aufgabe: Aufgabe;
  paket: Paket;
  projekt: Projekt;
  faellig?: string;
}

/** Offene Aufgaben aller laufenden Projekte (aktiv oder wartend). Pausierte/abgeschlossene Projekte verstopfen die Liste nicht. */
export function offeneAufgaben(d: Daten): OffeneAufgabe[] {
  const laufend = new Map(d.projekte.filter((p) => p.status === 'aktiv' || p.status === 'wartend').map((p) => [p.id, p]));
  const pakete = new Map(d.pakete.filter((p) => p.aktiv).map((p) => [p.id, p]));
  const out: OffeneAufgabe[] = [];
  for (const a of d.aufgaben) {
    if (!a.aktiv || a.erledigtAm) continue;
    const projekt = laufend.get(a.projektId);
    const paket = pakete.get(a.paketId);
    if (!projekt || !paket) continue;
    out.push({ aufgabe: a, paket, projekt, faellig: aufgabeFaellig(a, paketFrist(paket, projekt)) });
  }
  return out.sort((x, y) => (x.faellig ?? '9999').localeCompare(y.faellig ?? '9999'));
}
