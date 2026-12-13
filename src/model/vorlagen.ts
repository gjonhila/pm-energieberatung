import type { Gebaeudeart, Leistungsart, Vorhaben, Vorlage, VorlagePaket } from './types';
import seed from '../seed/vorlagen-v1.json';

/** Importformat "pm-vorlagen" Version 1 (aus Grundsteine überarbeitet, 13.12.2026). */
interface V1Datei {
  format: 'pm-vorlagen';
  version: 1;
  stand?: string;
  vorlagen: Array<{
    id: string;
    name: string;
    gruppe: string;
    foerderweg: string;
    beschreibung: string;
    ersetzt?: string[];
    pakete: VorlagePaket[];
    pruefen?: string[];
    // ab App-Version optional bereits enthalten:
    leistungsart?: Leistungsart;
    vorhaben?: Vorhaben[];
    gebaeudearten?: Gebaeudeart[];
    rechtsgrundlage?: string;
    entwurf?: boolean;
  }>;
}

const LEISTUNG_NACH_GRUPPE: Record<string, Leistungsart> = {
  Akquise: 'Akquise',
  Beratung: 'Beratung',
  'BEG Einzelmaßnahmen': 'Förderung',
  Effizienzhaus: 'Förderung',
  'GModG-Nachweis': 'Nachweis',
  'GEG-Nachweis': 'Nachweis',
  Energieausweis: 'Energieausweis',
};

/** Zuordnung der Startvorlagen zu Vorhaben, Gebäudeart und Regelwerk (eigene Annahme, in der App änderbar). */
const META: Record<string, { vorhaben: Vorhaben[]; gebaeudearten: Gebaeudeart[]; rechtsgrundlage: string }> = {
  anfrage: { vorhaben: [], gebaeudearten: [], rechtsgrundlage: '' },
  isfp: { vorhaben: ['Bestand', 'Sanierung'], gebaeudearten: ['WG'], rechtsgrundlage: 'BAFA EBW' },
  ebn: { vorhaben: ['Bestand', 'Sanierung'], gebaeudearten: ['NWG'], rechtsgrundlage: 'BAFA EBN' },
  heizentscheidung: { vorhaben: ['Bestand', 'Sanierung'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'GModG' },
  heizlast: { vorhaben: ['Neubau', 'Sanierung', 'Bestand'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'DIN EN 12831' },
  'beg-em': { vorhaben: ['Sanierung'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'BEG EM' },
  'beg-em-ho': { vorhaben: ['Sanierung', 'Bestand'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'BEG EM' },
  'heizung-kfw': { vorhaben: ['Sanierung'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'BEG EM (KfW 458)' },
  rechnungspruefung: { vorhaben: ['Sanierung'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'BEG' },
  'eh-sanierung': { vorhaben: ['Sanierung'], gebaeudearten: ['WG'], rechtsgrundlage: 'BEG WG (KfW 261), GModG' },
  neubau: { vorhaben: ['Neubau'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'GModG, KfW-Neubauförderung' },
  wsn: { vorhaben: ['Neubau'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'GModG' },
  'ea-bedarf': { vorhaben: ['Bestand', 'Neubau', 'Sanierung'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'GModG' },
  'ea-verbrauch': { vorhaben: ['Bestand'], gebaeudearten: ['WG', 'NWG'], rechtsgrundlage: 'GModG' },
};

/** Entwurf: Nachweis bei Sanierung/Erweiterung im Bestand. Fachlich noch zu prüfen. */
export const ENTWURF_BESTAND: Vorlage = {
  id: 'wsn-bestand',
  name: 'Nachweis Sanierung / Erweiterung im Bestand (GModG)',
  gruppe: 'GModG-Nachweis',
  foerderweg: '–',
  beschreibung:
    'Ordnungsrechtlicher Nachweis bei Änderung oder Erweiterung bestehender Gebäude, ohne Förderung. Entwurf ohne Grundsteine-Vorbild.',
  leistungsart: 'Nachweis',
  vorhaben: ['Sanierung', 'Erweiterung'],
  gebaeudearten: ['WG', 'NWG'],
  rechtsgrundlage: 'GModG',
  ersetzt: [],
  entwurf: true,
  pruefen: ['Entwurf: Aufgaben und Nachweisverfahren gegen die geltende GModG-Fassung prüfen und anpassen.'],
  pakete: [
    {
      paket: 'Grundlagen klären',
      frist: { wert: 14, einheit: 'Tage', bezug: 'S' },
      art: null,
      optional: false,
      aufgaben: [
        { text: 'Bestandsunterlagen anfordern (Pläne, Baujahr, Bauteilaufbauten, Fotos)', kunde: true },
        { text: 'Umfang der Änderung festlegen (betroffene Bauteile und Flächen)' },
        { text: 'Nachweisverfahren festlegen (Bauteilanforderungen oder Gesamtbilanz)' },
        { text: 'Erweiterung: Anforderungen an neu geschaffene Nutzfläche prüfen', optional: true },
        { text: 'Ausnahmen oder Befreiung prüfen', optional: true },
      ],
    },
    {
      paket: 'Nachweis erstellen',
      frist: { wert: 30, einheit: 'Tage', bezug: 'S' },
      art: 'FRIST',
      optional: false,
      aufgaben: [
        { text: 'Bauteile bzw. Gebäude in der Software erfassen' },
        { text: 'U-Werte der geänderten Bauteile nachweisen' },
        { text: 'Anschlussdetails und Wärmebrücken bewerten', optional: true },
        { text: 'Sommerlicher Wärmeschutz (DIN 4108-2)', optional: true },
        { text: 'Feuchteschutz prüfen (Tauwasser, ggf. hygrothermische Simulation)', optional: true },
        { text: 'Nachweis und Dokumentation übergeben' },
      ],
    },
    {
      paket: 'Abschluss nach Fertigstellung',
      frist: { wert: 1, einheit: 'Monate', bezug: 'F' },
      art: null,
      optional: false,
      aufgaben: [
        { text: 'Unternehmererklärungen anfordern', kunde: true },
        { text: 'Energieausweis ausstellen', optional: true },
        { text: 'Projektdokumentation ablegen' },
      ],
    },
  ],
};

export function importiereV1(datei: unknown): Vorlage[] {
  const d = datei as V1Datei;
  if (!d || d.format !== 'pm-vorlagen' || d.version !== 1 || !Array.isArray(d.vorlagen)) {
    throw new Error('Keine gültige Vorlagen-Datei (erwartet format "pm-vorlagen", Version 1).');
  }
  return d.vorlagen.map((v) => {
    const meta = META[v.id];
    return {
      id: v.id,
      name: v.name,
      gruppe: v.gruppe,
      foerderweg: v.foerderweg,
      beschreibung: v.beschreibung,
      leistungsart: v.leistungsart ?? LEISTUNG_NACH_GRUPPE[v.gruppe] ?? 'Sonstiges',
      vorhaben: v.vorhaben ?? meta?.vorhaben ?? [],
      gebaeudearten: v.gebaeudearten ?? meta?.gebaeudearten ?? [],
      rechtsgrundlage: v.rechtsgrundlage ?? meta?.rechtsgrundlage ?? '',
      ersetzt: v.ersetzt ?? [],
      pakete: v.pakete,
      pruefen: v.pruefen ?? [],
      entwurf: v.entwurf,
      quelle: `pm-vorlagen v1${d.stand ? ' · ' + d.stand : ''}`,
    };
  });
}

export function startVorlagen(): Vorlage[] {
  return [...importiereV1(seed), ENTWURF_BESTAND];
}

export function exportiereV1(vorlagen: Vorlage[]) {
  return {
    format: 'pm-vorlagen',
    version: 1,
    stand: new Date().toISOString().slice(0, 10),
    fristbezug: { S: 'Projektstart', Z: 'Zuwendungsbescheid bzw. Zusage', F: 'Fertigstellung' },
    vorlagen: vorlagen.map(({ _v, geloescht, quelle, ...rest }: any) => rest),
  };
}
