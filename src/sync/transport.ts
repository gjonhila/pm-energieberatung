/** Ablage für die Änderungsdateien (OneDrive lokal oder per Microsoft Graph). Pfade relativ zum Sync-Ordner. */
export interface Transport {
  name: string;
  /** Unterordner bzw. Dateien in einem Ordner; fehlender Ordner = leere Liste. */
  liste(pfad: string): Promise<{ name: string; ordner: boolean }[]>;
  lies(pfad: string): Promise<string>;
  schreibe(pfad: string, inhalt: string): Promise<void>;
}

/** Transport im Arbeitsspeicher, für Tests. */
export class SpeicherTransport implements Transport {
  name = 'Speicher';
  dateien = new Map<string, string>();
  async liste(pfad: string) {
    const prefix = pfad ? pfad.replace(/\/$/, '') + '/' : '';
    const namen = new Map<string, boolean>();
    for (const k of this.dateien.keys()) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      const [kopf, ...weiter] = rest.split('/');
      namen.set(kopf, weiter.length > 0);
    }
    return [...namen].map(([name, ordner]) => ({ name, ordner }));
  }
  async lies(pfad: string) {
    const v = this.dateien.get(pfad);
    if (v === undefined) throw new Error('nicht gefunden: ' + pfad);
    return v;
  }
  async schreibe(pfad: string, inhalt: string) {
    this.dateien.set(pfad, inhalt);
  }
}
