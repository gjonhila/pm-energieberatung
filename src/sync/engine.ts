import { db, getMeta, setMeta, type Op } from '../data/db';
import { initGeraet, spieleEin } from '../data/store';
import type { Transport } from './transport';

/**
 * Sync über Änderungsdateien (Konzept Option A):
 *   <Sync-Ordner>/geraete/<geräte-id>/<erste-seq>-<letzte-seq>.json
 * Jedes Gerät schreibt nur in seinen eigenen Ordner und liest die Ordner der anderen.
 * Die lokale Datenbank selbst liegt nie auf OneDrive.
 */
const WURZEL = 'geraete';
const pad = (n: number) => String(n).padStart(10, '0');

export interface SyncErgebnis {
  gesendet: number;
  empfangen: number;
  geaendert: number;
  zeit: string;
}

export async function synchronisiere(t: Transport, geraeteName = '', schritt: (text: string) => void = () => {}): Promise<SyncErgebnis> {
  const ich = await initGeraet();
  schritt('prüfe eigene Änderungen');

  // 1) eigene neue Ops hochladen
  const bisher = await getMeta<number>('gesendetBis', 0);
  const neue = await db.ops.where('seq').above(bisher).toArray();
  if (neue.length) {
    const erste = neue[0].seq!;
    const letzte = neue[neue.length - 1].seq!;
    const inhalt = JSON.stringify({
      format: 'pm-sync',
      version: 1,
      geraet: ich,
      ops: neue.map(({ seq, ...o }) => o),
    });
    console.info('[Sync] sende', neue.length, 'Änderungen');
    schritt(`sende ${neue.length} Änderungen`);
    await t.schreibe(`${WURZEL}/${ich}/${pad(erste)}-${pad(letzte)}.json`, inhalt);
    await setMeta('gesendetBis', letzte);
  }
  if (geraeteName) {
    schritt('schreibe Geräteinfo');
    try {
      await t.schreibe(`${WURZEL}/${ich}/geraet.json`, JSON.stringify({ id: ich, name: geraeteName, stand: new Date().toISOString() }));
    } catch (e) {
      // Geräteinfo ist nur eine Beschriftung; der Sync läuft auch ohne sie weiter.
      console.warn('[Sync] Geräteinfo nicht geschrieben', e);
    }
  }

  // 2) Änderungen der anderen Geräte einlesen
  const gelesen = await getMeta<Record<string, number>>('gelesenBis', {});
  let empfangen = 0;
  let geaendert = 0;
  schritt('lese Geräteliste');
  for (const g of await t.liste(WURZEL)) {
    if (!g.ordner || g.name === ich) continue;
    const dateien = (await t.liste(`${WURZEL}/${g.name}`))
      .filter((d) => !d.ordner && /^\d{10}-\d{10}\.json$/.test(d.name))
      .map((d) => ({ name: d.name, letzte: Number(d.name.slice(11, 21)) }))
      .filter((d) => d.letzte > (gelesen[g.name] ?? 0))
      .sort((a, b) => a.letzte - b.letzte);
    schritt(`lese ${dateien.length} Dateien von Gerät ${g.name}`);
    for (const d of dateien) {
      const daten = JSON.parse(await t.lies(`${WURZEL}/${g.name}/${d.name}`)) as { ops: Op[] };
      empfangen += daten.ops.length;
      geaendert += await spieleEin(daten.ops);
      gelesen[g.name] = d.letzte;
      await setMeta('gelesenBis', gelesen);
    }
  }

  const ergebnis = { gesendet: neue.length, empfangen, geaendert, zeit: new Date().toISOString() };
  await setMeta('letzterSync', ergebnis);
  return ergebnis;
}
