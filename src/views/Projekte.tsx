import { useState } from 'react';
import { projektInfo, type Daten, type ProjektInfo } from '../data/abfragen';
import { LEISTUNGSARTEN, PROJEKT_STATUS, VORHABEN, type ProjektStatus } from '../model/types';
import { DatumBadge, Fortschritt } from '../ui';

export function Projekte({ d }: { d: Daten }) {
  const [suche, setSuche] = useState('');
  const [status, setStatus] = useState<'laufend' | ProjektStatus | 'alle'>('laufend');
  const [leistung, setLeistung] = useState('');
  const [vorhaben, setVorhaben] = useState('');
  const [ansicht, setAnsicht] = useState<'liste' | 'board'>('liste');

  let projekte = d.projekte;
  if (status === 'laufend') projekte = projekte.filter((p) => p.status === 'aktiv' || p.status === 'wartend');
  else if (status !== 'alle') projekte = projekte.filter((p) => p.status === status);
  if (leistung) projekte = projekte.filter((p) => p.leistungsart === leistung);
  if (vorhaben) projekte = projekte.filter((p) => p.vorhaben === vorhaben);
  if (suche) {
    const s = suche.toLowerCase();
    projekte = projekte.filter((p) => {
      const k = d.kontakte.find((k) => k.id === p.kontaktId);
      return `${p.nummer} ${p.titel} ${p.vorlageName} ${k?.name ?? ''} ${p.gebaeude?.ort ?? ''} ${p.gebaeude?.strasse ?? ''}`
        .toLowerCase()
        .includes(s);
    });
  }
  const infos = projekte.map((p) => projektInfo(d, p)).sort((a, b) => b.projekt.nummer.localeCompare(a.projekt.nummer));

  return (
    <div className="seite">
      <div className="kopf">
        <h1>Projekte</h1>
        <a className="knopf primaer" href="#/neu">
          + Neues Projekt
        </a>
      </div>
      <div className="leiste">
        <input placeholder="Suchen (Nr., Titel, Kontakt, Ort) …" value={suche} onChange={(e) => setSuche(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
          <option value="laufend">laufend (aktiv + wartend)</option>
          {PROJEKT_STATUS.map((s) => (
            <option key={s}>{s}</option>
          ))}
          <option value="alle">alle</option>
        </select>
        <select value={leistung} onChange={(e) => setLeistung(e.target.value)}>
          <option value="">alle Leistungsarten</option>
          {LEISTUNGSARTEN.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select value={vorhaben} onChange={(e) => setVorhaben(e.target.value)}>
          <option value="">alle Vorhaben</option>
          {VORHABEN.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <div className="segmente">
          <button className={ansicht === 'liste' ? 'aktiv' : ''} onClick={() => setAnsicht('liste')}>
            Liste
          </button>
          <button className={ansicht === 'board' ? 'aktiv' : ''} onClick={() => setAnsicht('board')}>
            Board
          </button>
        </div>
      </div>
      {infos.length === 0 && (
        <section className="karte">
          <p className="leer">
            Keine Projekte. <a href="#/neu">Erstes Projekt aus einer Vorlage anlegen</a>
          </p>
        </section>
      )}
      {infos.length > 0 && ansicht === 'liste' && <Liste infos={infos} />}
      {infos.length > 0 && ansicht === 'board' && <Board infos={infos} />}
    </div>
  );
}

function Liste({ infos }: { infos: ProjektInfo[] }) {
  return (
    <section className="karte">
      <table className="tabelle">
        <thead>
          <tr>
            <th>Nr.</th>
            <th>Projekt</th>
            <th className="breit">Kontakt</th>
            <th>Fortschritt</th>
            <th className="breit">Aktuelles Paket</th>
            <th>Nächste Frist</th>
          </tr>
        </thead>
        <tbody>
          {infos.map((i) => (
            <tr key={i.projekt.id} onClick={() => (location.hash = `#/projekt/${i.projekt.id}`)}>
              <td className="nr">{i.projekt.nummer}</td>
              <td>
                {i.projekt.titel}
                <small>
                  {i.projekt.vorlageName}
                  {i.projekt.status !== 'aktiv' && <span className={`tag status-${i.projekt.status}`}>{i.projekt.status}</span>}
                </small>
              </td>
              <td className="breit">{i.kontakt?.name ?? '–'}</td>
              <td>
                <Fortschritt erledigt={i.gesamt - i.offen} gesamt={i.gesamt} />
              </td>
              <td className="breit">{i.aktuellesPaket?.paket.titel ?? '–'}</td>
              <td>{i.naechsteFrist ? <DatumBadge datum={i.naechsteFrist.datum} /> : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Board({ infos }: { infos: ProjektInfo[] }) {
  const spalten = [...new Set(infos.map((i) => i.projekt.leistungsart))];
  return (
    <div className="board">
      {spalten.map((s) => (
        <div key={s} className="spalte">
          <h3>
            {s} <span className="leise">{infos.filter((i) => i.projekt.leistungsart === s).length}</span>
          </h3>
          {infos
            .filter((i) => i.projekt.leistungsart === s)
            .map((i) => (
              <a key={i.projekt.id} className="kartchen" href={`#/projekt/${i.projekt.id}`}>
                <b>
                  {i.projekt.nummer} · {i.projekt.titel}
                </b>
                <small>{i.aktuellesPaket?.paket.titel ?? 'alle Pakete erledigt'}</small>
                <span className="fuss">
                  <Fortschritt erledigt={i.gesamt - i.offen} gesamt={i.gesamt} />
                  {i.naechsteFrist && <DatumBadge datum={i.naechsteFrist.datum} />}
                </span>
              </a>
            ))}
        </div>
      ))}
    </div>
  );
}
