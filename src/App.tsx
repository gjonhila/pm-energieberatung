import { useEffect, useState } from 'react';
import { useRoute } from './ui';
import { useDaten } from './data/abfragen';
import { Uebersicht } from './views/Uebersicht';
import { Projekte } from './views/Projekte';
import { ProjektDetail } from './views/ProjektDetail';
import { NeuesProjekt } from './views/NeuesProjekt';
import { Aufgaben } from './views/Aufgaben';
import { Fristen } from './views/Fristen';
import { Kontakte } from './views/Kontakte';
import { Vorlagen, VorlageDetail } from './views/Vorlagen';
import { Einstellungen } from './views/Einstellungen';
import { autoSync, syncStatus, type SyncStatus } from './sync/steuerung';

const NAV = [
  ['', 'Übersicht', '◎'],
  ['projekte', 'Projekte', '▦'],
  ['aufgaben', 'Aufgaben', '✓'],
  ['fristen', 'Fristen', '⏱'],
  ['kontakte', 'Kontakte', '☺'],
  ['vorlagen', 'Vorlagen', '❐'],
  ['einstellungen', 'Einstellungen', '⚙'],
] as const;

export function App() {
  const route = useRoute();
  const d = useDaten();
  const [sync, setSync] = useState<SyncStatus>(syncStatus.aktuell);
  useEffect(() => syncStatus.abonniere(setSync), []);
  useEffect(() => autoSync(), []);

  const seite = route[0] ?? '';
  let inhalt;
  if (!d) inhalt = <p className="leer">Lade …</p>;
  else if (seite === '') inhalt = <Uebersicht d={d} />;
  else if (seite === 'projekte') inhalt = <Projekte d={d} />;
  else if (seite === 'projekt' && route[1]) inhalt = <ProjektDetail d={d} id={route[1]} />;
  else if (seite === 'neu') inhalt = <NeuesProjekt d={d} vorlageId={route[1]} />;
  else if (seite === 'aufgaben') inhalt = <Aufgaben d={d} />;
  else if (seite === 'fristen') inhalt = <Fristen d={d} />;
  else if (seite === 'kontakte') inhalt = <Kontakte d={d} id={route[1]} />;
  else if (seite === 'vorlagen') inhalt = route[1] ? <VorlageDetail d={d} id={route[1]} /> : <Vorlagen d={d} />;
  else if (seite === 'einstellungen') inhalt = <Einstellungen />;
  else inhalt = <p className="leer">Seite nicht gefunden.</p>;

  const aktivNav = seite === 'projekt' || seite === 'neu' ? 'projekte' : seite;
  return (
    <div className="app">
      <nav className="nav">
        <div className="marke">Projekte</div>
        {NAV.map(([pfad, label, icon]) => (
          <a key={pfad} href={`#/${pfad}`} className={aktivNav === pfad ? 'aktiv' : ''}>
            <span className="icon">{icon}</span>
            <span className="label">{label}</span>
          </a>
        ))}
        <div className={`syncstatus sync-${sync.zustand}`} title={sync.text}>
          <span className="punkt" /> <span className="label">{sync.kurz}</span>
        </div>
      </nav>
      <main>
        {import.meta.env.VITE_VORSCHAU && (
          <div className="vorschau">Vorschau zum Durchklicken: Daten bleiben nur in diesem Browser, Sync und Dialoge sind hier abgeschaltet.</div>
        )}
        {inhalt}
      </main>
    </div>
  );
}
