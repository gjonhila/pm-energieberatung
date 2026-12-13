import { offeneAufgaben, projektInfo, type Daten } from '../data/abfragen';
import { addiere, formatDatum, heute } from '../model/fristen';
import { DatumBadge } from '../ui';
import { AufgabeZeile } from './Aufgaben';

export function Uebersicht({ d }: { d: Daten }) {
  const h = heute();
  const woche = addiere(h, 7, 'Tage');
  const offen = offeneAufgaben(d);
  const ueberfaellig = offen.filter((o) => o.faellig && o.faellig < h);
  const dieseWoche = offen.filter((o) => o.faellig && o.faellig >= h && o.faellig <= woche);
  const kunde = offen.filter((o) => o.aufgabe.wartetAufKunde || o.aufgabe.kunde);
  const laufend = d.projekte.filter((p) => p.status === 'aktiv' || p.status === 'wartend');
  const infos = laufend.map((p) => projektInfo(d, p));
  const fristen = infos
    .filter((i) => i.naechsteFrist && i.naechsteFrist.datum <= addiere(h, 30, 'Tage'))
    .sort((a, b) => a.naechsteFrist!.datum.localeCompare(b.naechsteFrist!.datum));
  const ohneZusage = infos.filter((i) => i.pakete.some((p) => p.frist.offenWeil && !p.erledigt));

  return (
    <div className="seite">
      <h1>Übersicht</h1>
      <p className="untertitel">Stand {formatDatum(h)}</p>
      <div className="kacheln">
        <a className="kachel rot" href="#/aufgaben?filter=ueberfaellig">
          <b>{ueberfaellig.length}</b>
          <span>überfällige Aufgaben</span>
        </a>
        <a className="kachel gelb" href="#/aufgaben?filter=woche">
          <b>{dieseWoche.length}</b>
          <span>fällig in 7 Tagen</span>
        </a>
        <a className="kachel" href="#/aufgaben?filter=kunde">
          <b>{kunde.length}</b>
          <span>bei Kund:in</span>
        </a>
        <a className="kachel" href="#/projekte">
          <b>{laufend.length}</b>
          <span>laufende Projekte</span>
        </a>
      </div>

      <div className="zweispaltig">
        <section className="karte">
          <h2>Fristen in den nächsten 30 Tagen</h2>
          {fristen.length === 0 && <p className="leer">Keine Fristen.</p>}
          {fristen.map((i) => (
            <a key={i.projekt.id} className="zeile" href={`#/projekt/${i.projekt.id}`}>
              <DatumBadge datum={i.naechsteFrist!.datum} />
              <span className="haupt">
                {i.naechsteFrist!.titel}
                <small>
                  {i.projekt.nummer} · {i.projekt.titel}
                </small>
              </span>
            </a>
          ))}
          {ohneZusage.length > 0 && (
            <>
              <h3>Frist offen, Bezugsdatum fehlt</h3>
              {ohneZusage.map((i) => (
                <a key={i.projekt.id} className="zeile" href={`#/projekt/${i.projekt.id}`}>
                  <span className="badge ampel-offen">offen</span>
                  <span className="haupt">
                    {i.projekt.nummer} · {i.projekt.titel}
                    <small>{i.pakete.find((p) => p.frist.offenWeil)?.frist.offenWeil}</small>
                  </span>
                </a>
              ))}
            </>
          )}
        </section>
        <section className="karte">
          <h2>Überfällig und diese Woche</h2>
          {[...ueberfaellig, ...dieseWoche].length === 0 && <p className="leer">Nichts fällig.</p>}
          {[...ueberfaellig, ...dieseWoche].slice(0, 25).map((o) => (
            <AufgabeZeile key={o.aufgabe.id} o={o} mitProjekt />
          ))}
        </section>
      </div>
    </div>
  );
}
