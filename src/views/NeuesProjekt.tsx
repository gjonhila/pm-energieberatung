import { useEffect, useState } from 'react';
import type { Daten } from '../data/abfragen';
import { naechsteNummer, neuerKontakt, projektAusVorlage } from '../data/aktionen';
import { fristText, heute } from '../model/fristen';
import { GEBAEUDEART_LABEL, LEISTUNGSARTEN, VORHABEN, type Gebaeudeart, type Vorhaben, type Vorlage } from '../model/types';
import { Feld, gehe } from '../ui';

export function NeuesProjekt({ d, vorlageId }: { d: Daten; vorlageId?: string }) {
  const vorlage = d.vorlagen.find((v) => v.id === vorlageId);
  if (!vorlage) return <VorlageWaehlen d={d} />;
  return <Formular d={d} vorlage={vorlage} />;
}

function VorlageWaehlen({ d }: { d: Daten }) {
  const [leistung, setLeistung] = useState('');
  const [vorhaben, setVorhaben] = useState('');
  const [art, setArt] = useState('');
  const passt = d.vorlagen
    .filter((v) => !leistung || v.leistungsart === leistung)
    .filter((v) => !vorhaben || v.vorhaben.length === 0 || v.vorhaben.includes(vorhaben as Vorhaben))
    .filter((v) => !art || v.gebaeudearten.length === 0 || v.gebaeudearten.includes(art as Gebaeudeart))
    .sort((a, b) => LEISTUNGSARTEN.indexOf(a.leistungsart) - LEISTUNGSARTEN.indexOf(b.leistungsart) || a.name.localeCompare(b.name));
  return (
    <div className="seite">
      <a href="#/projekte" className="zurueck">
        ← Projekte
      </a>
      <h1>Neues Projekt: Vorlage wählen</h1>
      <div className="leiste">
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
        <select value={art} onChange={(e) => setArt(e.target.value)}>
          <option value="">WG und NWG</option>
          {Object.entries(GEBAEUDEART_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div className="vorlagenraster">
        {passt.map((v) => (
          <a key={v.id} className="kartchen" href={`#/neu/${v.id}`}>
            <span className="leise">
              {v.leistungsart} · {v.gruppe}
            </span>
            <b>
              {v.name} {v.entwurf && <span className="tag warte">Entwurf</span>}
            </b>
            <small>{v.beschreibung}</small>
            <span className="fuss leise">
              {v.pakete.length} Pakete · {v.rechtsgrundlage || v.foerderweg}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

function Formular({ d, vorlage }: { d: Daten; vorlage: Vorlage }) {
  const [titel, setTitel] = useState('');
  const [nummer, setNummer] = useState('');
  const [start, setStart] = useState(heute());
  const [kontaktId, setKontaktId] = useState('');
  const [kontaktNeu, setKontaktNeu] = useState('');
  const [vorhaben, setVorhaben] = useState<Vorhaben | ''>(vorlage.vorhaben.length === 1 ? vorlage.vorhaben[0] : '');
  const [art, setArt] = useState<Gebaeudeart | ''>(vorlage.gebaeudearten.length === 1 ? vorlage.gebaeudearten[0] : '');
  const [strasse, setStrasse] = useState('');
  const [plz, setPlz] = useState('');
  const [ort, setOrt] = useState('');
  const [optional, setOptional] = useState<Set<string>>(new Set());
  const [laeuft, setLaeuft] = useState(false);

  useEffect(() => {
    naechsteNummer().then(setNummer);
  }, []);

  const umschalten = (k: string) => {
    const n = new Set(optional);
    n.has(k) ? n.delete(k) : n.add(k);
    setOptional(n);
  };

  const anlegen = async () => {
    setLaeuft(true);
    let kid = kontaktId || undefined;
    if (!kid && kontaktNeu.trim()) kid = await neuerKontakt(kontaktNeu.trim());
    const kontaktName = d.kontakte.find((k) => k.id === kid)?.name ?? kontaktNeu.trim();
    const t = titel.trim() || [kontaktName, vorlage.name].filter(Boolean).join(' – ');
    const id = await projektAusVorlage({
      vorlage,
      titel: t,
      nummer,
      start,
      kontaktId: kid,
      vorhaben: vorhaben || undefined,
      gebaeudeart: art || undefined,
      gebaeude: strasse || plz || ort ? { strasse, plz, ort } : undefined,
      optionalAn: optional,
    });
    gehe(`projekt/${id}`);
  };

  return (
    <div className="seite">
      <a href="#/neu" className="zurueck">
        ← andere Vorlage
      </a>
      <h1>Neues Projekt: {vorlage.name}</h1>
      {vorlage.entwurf && <p className="hinweisbox">Diese Vorlage ist ein Entwurf und fachlich noch nicht geprüft.</p>}
      <section className="karte raster">
        <Feld label="Projektnummer">
          <input value={nummer} onChange={(e) => setNummer(e.target.value)} />
        </Feld>
        <Feld label="Projektstart">
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </Feld>
        <Feld label="Titel (leer = Kontakt – Vorlage)">
          <input value={titel} onChange={(e) => setTitel(e.target.value)} />
        </Feld>
        <Feld label="Kontakt">
          <select value={kontaktId} onChange={(e) => setKontaktId(e.target.value)}>
            <option value="">neu anlegen …</option>
            {d.kontakte
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
          </select>
        </Feld>
        {!kontaktId && (
          <Feld label="Name neuer Kontakt">
            <input value={kontaktNeu} onChange={(e) => setKontaktNeu(e.target.value)} />
          </Feld>
        )}
        <Feld label="Vorhaben">
          <select value={vorhaben} onChange={(e) => setVorhaben(e.target.value as any)}>
            <option value="">–</option>
            {VORHABEN.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </Feld>
        <Feld label="Gebäudeart">
          <select value={art} onChange={(e) => setArt(e.target.value as any)}>
            <option value="">–</option>
            {Object.entries(GEBAEUDEART_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Feld>
        <Feld label="Gebäude: Straße">
          <input value={strasse} onChange={(e) => setStrasse(e.target.value)} />
        </Feld>
        <Feld label="PLZ">
          <input value={plz} onChange={(e) => setPlz(e.target.value)} />
        </Feld>
        <Feld label="Ort">
          <input value={ort} onChange={(e) => setOrt(e.target.value)} />
        </Feld>
      </section>

      <h2>Ablauf aus der Vorlage</h2>
      <p className="leise">Optionale Pakete und Aufgaben sind abgewählt. Haken setzen, um sie zu übernehmen; später im Projekt ebenfalls änderbar.</p>
      {vorlage.pakete.map((p, pi) => (
        <section key={pi} className={`karte paket ${p.optional && !optional.has(`${pi}`) ? 'gedimmt' : ''}`}>
          <div className="paketkopf">
            <h3>
              {p.optional && <input type="checkbox" checked={optional.has(`${pi}`)} onChange={() => umschalten(`${pi}`)} />} {p.paket}
              {p.art === 'FRIST' && <span className="tag frist">FRIST</span>}
            </h3>
            <span className="leise">{fristText(p.frist)}</span>
          </div>
          {p.aufgaben.map((a, ai) => (
            <div key={ai} className={`zeile ${a.optional && !optional.has(`${pi}.${ai}`) ? 'gedimmt' : ''}`}>
              {a.optional ? <input type="checkbox" checked={optional.has(`${pi}.${ai}`)} onChange={() => umschalten(`${pi}.${ai}`)} /> : <span className="punkt-platz">•</span>}
              <span className="haupt">
                {a.text}
                {a.kunde && <span className="tag kunde">Kund:in</span>}
                {a.hinweis && <small className="hinweis">ⓘ {a.hinweis}</small>}
              </span>
            </div>
          ))}
        </section>
      ))}
      <div className="knoepfe">
        <button className="knopf primaer" disabled={laeuft || !nummer} onClick={anlegen}>
          Projekt anlegen
        </button>
      </div>
    </div>
  );
}
