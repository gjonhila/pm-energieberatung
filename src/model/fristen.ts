import type { Aufgabe, Frist, Paket, Projekt } from './types';

/** ISO-Datum (YYYY-MM-DD) in lokaler Zeit. */
export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const t = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${t}`;
}

export function parseIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function heute(): string {
  return isoDate(new Date());
}

/** Addiert Tage, Wochen oder Monate. Monatsende wird gekappt (31.01. + 1 Monat = 28./29.02.). */
export function addiere(datum: string, wert: number, einheit: Frist['einheit']): string {
  const d = parseIso(datum);
  if (einheit === 'Tage') d.setDate(d.getDate() + wert);
  else if (einheit === 'Wochen') d.setDate(d.getDate() + wert * 7);
  else {
    const tag = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + wert);
    const letzter = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(tag, letzter));
  }
  return isoDate(d);
}

export interface FristErgebnis {
  datum?: string;
  /** Warum kein Datum berechnet werden konnte. */
  offenWeil?: string;
  manuell?: boolean;
}

const BEZUG_TEXT = { S: 'Projektstart', Z: 'Zusage', F: 'Fertigstellung' } as const;

export function paketFrist(paket: Pick<Paket, 'frist' | 'fristManuell'>, projekt: Pick<Projekt, 'bezugsdaten'>): FristErgebnis {
  if (paket.fristManuell) return { datum: paket.fristManuell, manuell: true };
  if (!paket.frist) return {};
  const basis = projekt.bezugsdaten?.[paket.frist.bezug];
  if (!basis) return { offenWeil: `${BEZUG_TEXT[paket.frist.bezug]} fehlt` };
  return { datum: addiere(basis, paket.frist.wert, paket.frist.einheit) };
}

export function aufgabeFaellig(a: Pick<Aufgabe, 'faelligManuell'>, paketErgebnis: FristErgebnis): string | undefined {
  return a.faelligManuell ?? paketErgebnis.datum;
}

export type Ampel = 'ueberfaellig' | 'bald' | 'ok' | 'offen';

export function ampel(datum: string | undefined, bezugHeute = heute(), baldTage = 7): Ampel {
  if (!datum) return 'offen';
  if (datum < bezugHeute) return 'ueberfaellig';
  if (datum <= addiere(bezugHeute, baldTage, 'Tage')) return 'bald';
  return 'ok';
}

export function formatDatum(s?: string): string {
  if (!s) return '–';
  const [y, m, d] = s.split('-');
  return `${d}.${m}.${y}`;
}

export function fristText(f: Frist | null): string {
  if (!f) return 'ohne Frist';
  return `${f.wert} ${f.einheit} nach ${BEZUG_TEXT[f.bezug]}`;
}
