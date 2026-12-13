import { useEffect, useState } from 'react';
import { getMeta, setMeta } from '../data/db';
import { herunterladen, sicherungErstellen } from '../data/aktionen';
import { initGeraet } from '../data/store';
import { berechtigung, gespeicherterOrdner, ordnerZugriffMoeglich, waehleOrdner } from '../sync/ordner';
import { graphAbmelden, graphAnmelden, graphKonto, type GraphEinstellungen } from '../sync/graph';
import {
  graphEinstellungen,
  jetztSynchronisieren,
  syncArt,
  syncStatus,
  setzeSyncArt,
  type SyncArt,
  type SyncStatus,
} from '../sync/steuerung';
import { Feld } from '../ui';

export function Einstellungen() {
  const [art, setArt] = useState<SyncArt>('aus');
  const [geraet, setGeraet] = useState('');
  const [name, setName] = useState('');
  const [ordner, setOrdner] = useState<string>('');
  const [graph, setGraph] = useState<GraphEinstellungen>({ clientId: '825103a2-0594-401b-9039-0a199a2831b7', tenant: 'consumers', ordner: 'PM-App/sync' });
  const [konto, setKonto] = useState<string>('');
  const [status, setStatus] = useState<SyncStatus>(syncStatus.aktuell);

  useEffect(() => syncStatus.abonniere(setStatus), []);
  useEffect(() => {
    (async () => {
      setArt(await syncArt());
      setGeraet(await initGeraet());
      setName(await getMeta('geraeteName', ''));
      const h = await gespeicherterOrdner();
      if (h) setOrdner(h.name);
      const g = await graphEinstellungen();
      setGraph(g);
      if (g.clientId) {
        try {
          const k = await graphKonto(g);
          setKonto(k?.username ?? '');
        } catch {
          /* Client-ID ungültig */
        }
      }
    })();
  }, []);

  const artSetzen = async (a: SyncArt) => {
    setArt(a);
    await setzeSyncArt(a);
  };

  const graphSpeichern = async (g: GraphEinstellungen) => {
    setGraph(g);
    await setMeta('graph', g);
  };

  return (
    <div className="seite">
      <h1>Einstellungen</h1>

      <section className="karte">
        <h2>Dieses Gerät</h2>
        <div className="raster">
          <Feld label="Gerätename (erscheint in den Sync-Dateien)">
            <input value={name} placeholder="z. B. MacBook, iPhone, Büro-PC" onChange={(e) => setName(e.target.value)} onBlur={() => setMeta('geraeteName', name)} />
          </Feld>
          <Feld label="Geräte-Kennung">
            <input value={geraet} readOnly />
          </Feld>
        </div>
      </section>

      <section className="karte">
        <h2>Sync über OneDrive</h2>
        <p className="leise">
          Jedes Gerät hält seine Daten lokal und schreibt nur seine eigenen Änderungsdateien in einen Ordner auf OneDrive. Die anderen Geräte lesen sie
          ein. Die Datenbank selbst liegt nicht auf OneDrive.
        </p>
        <div className="segmente">
          <button className={art === 'aus' ? 'aktiv' : ''} onClick={() => artSetzen('aus')}>
            Aus
          </button>
          <button className={art === 'ordner' ? 'aktiv' : ''} onClick={() => artSetzen('ordner')}>
            Lokaler OneDrive-Ordner
          </button>
          <button className={art === 'graph' ? 'aktiv' : ''} onClick={() => artSetzen('graph')}>
            OneDrive online (Microsoft-Konto)
          </button>
        </div>

        {art === 'ordner' && (
          <div className="block">
            {!ordnerZugriffMoeglich() ? (
              <p className="hinweisbox">
                Dieser Browser kann keine lokalen Ordner beschreiben (nur Edge oder Chrome auf Mac/Windows). Auf iPhone/iPad „OneDrive online“ verwenden.
              </p>
            ) : (
              <>
                <p>
                  Ordner: <b>{ordner || 'noch nicht gewählt'}</b>
                </p>
                <p className="leise">Lege im OneDrive-Ordner z. B. „PM-App/sync“ an und wähle ihn hier aus. Auf jedem Gerät denselben Ordner wählen.</p>
                <div className="knoepfe">
                  <button
                    onClick={async () => {
                      const h = await waehleOrdner();
                      setOrdner(h.name);
                    }}
                  >
                    Ordner wählen …
                  </button>
                  <button
                    onClick={async () => {
                      const h = await gespeicherterOrdner();
                      if (h) await berechtigung(h, true);
                      jetztSynchronisieren(true);
                    }}
                  >
                    Zugriff bestätigen und synchronisieren
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {art === 'graph' && (
          <div className="block">
            <div className="raster">
              <Feld label="Client-ID der App-Registrierung (Microsoft Entra)">
                <input value={graph.clientId} onChange={(e) => setGraph({ ...graph, clientId: e.target.value.trim() })} onBlur={() => graphSpeichern(graph)} />
              </Feld>
              <Feld label="Kontoart">
                <select value={graph.tenant} onChange={(e) => graphSpeichern({ ...graph, tenant: e.target.value })}>
                  <option value="common">privat oder geschäftlich</option>
                  <option value="consumers">privates Microsoft-Konto</option>
                  <option value="organizations">Microsoft 365 (geschäftlich)</option>
                </select>
              </Feld>
              <Feld label="Sync-Ordner in OneDrive">
                <input value={graph.ordner} onChange={(e) => setGraph({ ...graph, ordner: e.target.value })} onBlur={() => graphSpeichern(graph)} />
              </Feld>
            </div>
            <p>
              Angemeldet: <b>{konto || 'nein'}</b>
            </p>
            <div className="knoepfe">
              {!konto ? (
                <button disabled={!graph.clientId} onClick={() => graphAnmelden(graph)}>
                  Bei Microsoft anmelden
                </button>
              ) : (
                <button onClick={() => graphAbmelden(graph)}>Abmelden</button>
              )}
            </div>
          </div>
        )}

        {art !== 'aus' && (
          <div className="block">
            <div className={`syncstatus gross sync-${status.zustand}`}>
              <span className="punkt" /> {status.text}
            </div>
            <button className="knopf primaer" onClick={() => jetztSynchronisieren(true)}>
              Jetzt synchronisieren
            </button>
          </div>
        )}
      </section>

      <section className="karte">
        <h2>Sicherung</h2>
        <p className="leise">Vollständige Sicherung aller Projekte, Kontakte und Vorlagen als JSON-Datei, unabhängig vom Sync.</p>
        <button onClick={async () => herunterladen(`pm-sicherung-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await sicherungErstellen(), null, 1))}>
          Sicherung herunterladen
        </button>
      </section>

      <p className="leise klein">Version 0.1.0 · Daten liegen lokal in diesem Browser bzw. dieser App.</p>
    </div>
  );
}
