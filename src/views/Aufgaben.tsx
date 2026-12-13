import { useState } from 'react';
import { offeneAufgaben, type Daten, type OffeneAufgabe } from '../data/abfragen';
import { aendere } from '../data/store';
import { addiere, heute } from '../model/fristen';
import { DatumBadge } from '../ui';

export function AufgabeZeile({ o, mitProjekt }: { o: OffeneAufgabe; mitProjekt?: boolean }) {
  const a = o.aufgabe;
  return (
    <div className="zeile aufgabe">
      <input
        type="checkbox"
        checked={!!a.erledigtAm}
        onChange={(e) => aendere('aufgaben', a.id, { erledigtAm: e.target.checked ? heute() : undefined })}
        title="erledigt"
      />
      <DatumBadge datum={o.faellig} />
      <a className="haupt" href={`#/projekt/${o.projekt.id}`}>
        {a.text}
        {(a.kunde || a.wartetAufKunde) && <span className="tag kunde">Kund:in</span>}
        {mitProjekt && (
          <small>
            {o.projekt.nummer} · {o.projekt.titel} · {o.paket.titel}
          </small>
        )}
      </a>
    </div>
  );
}

const FILTER = [
  ['alle', 'Alle offenen'],
  ['ueberfaellig', 'Überfällig'],
  ['woche', 'Nächste 7 Tage'],
  ['kunde', 'Bei Kund:in'],
] as const;

export function Aufgaben({ d }: { d: Daten }) {
  const start = new URLSearchParams(location.hash.split('?')[1] ?? '').get('filter') ?? 'alle';
  const [filter, setFilter] = useState(start);
  const [suche, setSuche] = useState('');
  const h = heute();
  const woche = addiere(h, 7, 'Tage');
  let liste = offeneAufgaben(d);
  if (filter === 'ueberfaellig') liste = liste.filter((o) => o.faellig && o.faellig < h);
  if (filter === 'woche') liste = liste.filter((o) => o.faellig && o.faellig <= woche);
  if (filter === 'kunde') liste = liste.filter((o) => o.aufgabe.kunde || o.aufgabe.wartetAufKunde);
  if (suche) {
    const s = suche.toLowerCase();
    liste = liste.filter((o) => `${o.aufgabe.text} ${o.projekt.titel} ${o.projekt.nummer}`.toLowerCase().includes(s));
  }
  return (
    <div className="seite">
      <h1>Aufgaben</h1>
      <p className="untertitel">Offene Aufgaben aller aktiven und wartenden Projekte. Pausierte und abgeschlossene Projekte sind ausgeblendet.</p>
      <div className="leiste">
        <div className="segmente">
          {FILTER.map(([k, l]) => (
            <button key={k} className={filter === k ? 'aktiv' : ''} onClick={() => setFilter(k)}>
              {l}
            </button>
          ))}
        </div>
        <input placeholder="Suchen …" value={suche} onChange={(e) => setSuche(e.target.value)} />
      </div>
      <section className="karte">
        {liste.length === 0 && <p className="leer">Keine Aufgaben.</p>}
        {liste.map((o) => (
          <AufgabeZeile key={o.aufgabe.id} o={o} mitProjekt />
        ))}
      </section>
    </div>
  );
}
