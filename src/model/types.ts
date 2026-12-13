// Datenmodell der Projektmanagement-App.
// Alle Datensätze sind flache Objekte mit stabiler id. Änderungen laufen über
// data/store.ts, das je Feld einen Zeitstempel führt (Sync per Änderungsprotokoll).

/** Bezugsdaten, auf die sich relative Fristen beziehen. Erweiterbar. */
export type Bezug = 'S' | 'Z' | 'F';
export const BEZUG_LABEL: Record<Bezug, string> = {
  S: 'Projektstart',
  Z: 'Zuwendungsbescheid / Zusage',
  F: 'Fertigstellung',
};

export type Einheit = 'Tage' | 'Wochen' | 'Monate';

export interface Frist {
  wert: number;
  einheit: Einheit;
  bezug: Bezug;
}

/** Art der Leistung: nicht nur Förderung, auch ordnungsrechtliche Nachweise. */
export type Leistungsart =
  | 'Akquise'
  | 'Beratung'
  | 'Förderung'
  | 'Nachweis'
  | 'Energieausweis'
  | 'Sonstiges';
export const LEISTUNGSARTEN: Leistungsart[] = ['Akquise', 'Beratung', 'Förderung', 'Nachweis', 'Energieausweis', 'Sonstiges'];

export type Vorhaben = 'Neubau' | 'Sanierung' | 'Erweiterung' | 'Bestand';
export const VORHABEN: Vorhaben[] = ['Neubau', 'Sanierung', 'Erweiterung', 'Bestand'];

export type Gebaeudeart = 'WG' | 'NWG';
export const GEBAEUDEART_LABEL: Record<Gebaeudeart, string> = { WG: 'Wohngebäude', NWG: 'Nichtwohngebäude' };

export type ProjektStatus = 'aktiv' | 'wartend' | 'pausiert' | 'abgeschlossen' | 'archiviert';
export const PROJEKT_STATUS: ProjektStatus[] = ['aktiv', 'wartend', 'pausiert', 'abgeschlossen', 'archiviert'];

// ---------- Vorlagen ----------

export interface VorlageAufgabe {
  text: string;
  optional?: boolean;
  hinweis?: string;
  /** Aufgabe liegt bei Kund:in (z. B. Unterlagen liefern). */
  kunde?: boolean;
  neu?: boolean;
}

export interface VorlagePaket {
  paket: string;
  frist: Frist | null;
  /** 'FRIST' = erscheint im Fristenmonitor (wie in Grundsteine). */
  art: 'FRIST' | null;
  optional: boolean;
  aufgaben: VorlageAufgabe[];
}

export interface Vorlage {
  id: string;
  name: string;
  gruppe: string;
  foerderweg: string;
  beschreibung: string;
  leistungsart: Leistungsart;
  /** Für welche Vorhaben/Gebäudearten die Vorlage passt (leer = alle). */
  vorhaben: Vorhaben[];
  gebaeudearten: Gebaeudeart[];
  /** Rechtsgrundlage bzw. Regelwerk, frei pflegbar (z. B. GModG, BEG EM). */
  rechtsgrundlage: string;
  ersetzt: string[];
  pakete: VorlagePaket[];
  pruefen: string[];
  /** Entwurf = fachlich noch nicht geprüft. */
  entwurf?: boolean;
  quelle?: string;
}

// ---------- Laufende Daten ----------

export interface Base {
  id: string;
  /** Pro Feld der Zeitstempel der letzten Änderung (HLC), für Sync-Zusammenführung. */
  _v?: Record<string, string>;
  geloescht?: boolean;
}

export interface Adresse {
  strasse?: string;
  plz?: string;
  ort?: string;
}

export interface Kontakt extends Base {
  name: string;
  firma?: string;
  email?: string;
  telefon?: string;
  adresse?: Adresse;
  notiz?: string;
}

export interface Projekt extends Base {
  nummer: string;
  titel: string;
  status: ProjektStatus;
  vorlageId?: string;
  vorlageName?: string;
  leistungsart: Leistungsart;
  vorhaben?: Vorhaben;
  gebaeudeart?: Gebaeudeart;
  rechtsgrundlage?: string;
  kontaktId?: string;
  gebaeude?: Adresse & { baujahr?: string; bezeichnung?: string };
  /** Datum je Bezug als ISO-Datum (YYYY-MM-DD). */
  bezugsdaten: Partial<Record<Bezug, string>>;
  /** OneDrive-Ordner relativ zum OneDrive-Stamm. */
  ordner?: string;
  notiz?: string;
  angelegt: string;
}

export interface Paket extends Base {
  projektId: string;
  pos: number;
  titel: string;
  frist: Frist | null;
  /** Manuell gesetztes Datum überschreibt die berechnete Frist. */
  fristManuell?: string;
  art: 'FRIST' | null;
  optional: boolean;
  /** Nicht aktive (abgewählte) optionale Pakete werden ausgeblendet. */
  aktiv: boolean;
}

export interface Aufgabe extends Base {
  projektId: string;
  paketId: string;
  pos: number;
  text: string;
  hinweis?: string;
  optional: boolean;
  aktiv: boolean;
  kunde: boolean;
  /** Markierung: wartet auf Kund:in. */
  wartetAufKunde?: boolean;
  erledigtAm?: string;
  faelligManuell?: string;
  notiz?: string;
}

export interface Foerderung extends Base {
  projektId: string;
  programm: string;
  antragsnummer?: string;
  antragGestellt?: string;
  zusage?: string;
  bewilligungsende?: string;
  verwendungsnachweis?: string;
  auszahlung?: string;
  betrag?: string;
  notiz?: string;
}

export type TableName = 'projekte' | 'pakete' | 'aufgaben' | 'kontakte' | 'foerderungen' | 'vorlagen';
export const SYNC_TABLES: TableName[] = ['projekte', 'pakete', 'aufgaben', 'kontakte', 'foerderungen', 'vorlagen'];
