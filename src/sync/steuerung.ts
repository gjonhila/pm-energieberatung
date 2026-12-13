import { db, getMeta, setMeta } from '../data/db';
import { synchronisiere } from './engine';
import { OrdnerTransport, berechtigung, gespeicherterOrdner } from './ordner';
import { GraphTransport, graphKonto, graphStart, type GraphEinstellungen } from './graph';
import type { Transport } from './transport';

export type SyncArt = 'aus' | 'ordner' | 'graph';

export interface SyncStatus {
  zustand: 'aus' | 'ok' | 'laeuft' | 'fehler' | 'wartet';
  kurz: string;
  text: string;
}

class Sender<T> {
  aktuell: T;
  private hoerer = new Set<(v: T) => void>();
  constructor(start: T) {
    this.aktuell = start;
  }
  setze(v: T) {
    this.aktuell = v;
    this.hoerer.forEach((h) => h(v));
  }
  abonniere(h: (v: T) => void) {
    this.hoerer.add(h);
    return () => {
      this.hoerer.delete(h);
    };
  }
}

export const syncStatus = new Sender<SyncStatus>({ zustand: 'aus', kurz: 'Sync aus', text: 'Kein Sync eingerichtet' });

export async function syncArt(): Promise<SyncArt> {
  return getMeta<SyncArt>('syncArt', 'aus');
}

export async function graphEinstellungen(): Promise<GraphEinstellungen> {
  // Standard: App-Registrierung "PM Energieberatung" (Entra, nur persönliche Microsoft-Konten), Client-ID ist kein Geheimnis.
  return getMeta<GraphEinstellungen>('graph', { clientId: '825103a2-0594-401b-9039-0a199a2831b7', tenant: 'consumers', ordner: 'PM-App/sync' });
}

export async function geraeteName(): Promise<string> {
  return getMeta<string>('geraeteName', '');
}

/** Transport ermitteln; `interaktiv` darf nach Ordner-Berechtigung fragen (nur nach Klick erlaubt). */
async function transport(interaktiv: boolean): Promise<Transport | null> {
  const art = await syncArt();
  if (art === 'ordner') {
    const h = await gespeicherterOrdner();
    if (!h) return null;
    if (!(await berechtigung(h, interaktiv))) {
      syncStatus.setze({ zustand: 'wartet', kurz: 'Freigabe nötig', text: 'Ordnerzugriff in Einstellungen bestätigen' });
      return null;
    }
    return new OrdnerTransport(h);
  }
  if (art === 'graph') {
    const e = await graphEinstellungen();
    if (!e.clientId || !(await graphKonto(e))) {
      syncStatus.setze({ zustand: 'wartet', kurz: 'Anmeldung nötig', text: 'Bei Microsoft anmelden (Einstellungen)' });
      return null;
    }
    return new GraphTransport(e);
  }
  return null;
}

let laeuft = false;

export async function jetztSynchronisieren(interaktiv = false) {
  if (laeuft) return;
  const art = await syncArt();
  if (art === 'aus') {
    syncStatus.setze({ zustand: 'aus', kurz: 'Sync aus', text: 'Kein Sync eingerichtet' });
    return;
  }
  const t = await transport(interaktiv);
  if (!t) return;
  laeuft = true;
  syncStatus.setze({ zustand: 'laeuft', kurz: 'Sync …', text: 'Synchronisiere' });
  try {
    const r = await Promise.race([
      synchronisiere(t, await geraeteName(), (schritt) =>
        syncStatus.setze({ zustand: 'laeuft', kurz: 'Sync …', text: `Synchronisiere: ${schritt}` }),
      ),
      new Promise<never>((_, nein) => setTimeout(() => nein(new Error('Zeitüberschreitung nach 90 s – Verbindung zu OneDrive prüfen')), 90_000)),
    ]);
    const zeit = new Date(r.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    syncStatus.setze({
      zustand: 'ok',
      kurz: `Sync ${zeit}`,
      text: `Zuletzt ${zeit}: ${r.gesendet} Änderungen gesendet, ${r.empfangen} empfangen (${t.name})`,
    });
  } catch (e: any) {
    console.error('[Sync]', e);
    syncStatus.setze({ zustand: 'fehler', kurz: 'Sync-Fehler', text: String(e?.message ?? e) });
  } finally {
    laeuft = false;
  }
}

export async function syncStart() {
  if ((await syncArt()) === 'graph') {
    try {
      await graphStart(await graphEinstellungen());
    } catch (e) {
      console.warn('Microsoft-Anmeldung', e);
    }
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
function bald(ms = 4000) {
  clearTimeout(timer);
  timer = setTimeout(() => jetztSynchronisieren(false), ms);
}

/** Automatisch: beim Start, alle 2 Minuten, beim Zurückkehren in die App und kurz nach lokalen Änderungen. */
export function autoSync() {
  bald(500);
  const iv = setInterval(() => jetztSynchronisieren(false), 120_000);
  const sichtbar = () => document.visibilityState === 'visible' && bald(300);
  document.addEventListener('visibilitychange', sichtbar);
  const hook = () => {
    bald();
  };
  db.ops.hook('creating', hook);
  return () => {
    clearInterval(iv);
    document.removeEventListener('visibilitychange', sichtbar);
    db.ops.hook('creating').unsubscribe(hook);
  };
}

export async function setzeSyncArt(art: SyncArt) {
  await setMeta('syncArt', art);
}
