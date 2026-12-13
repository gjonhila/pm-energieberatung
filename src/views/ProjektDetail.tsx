import { useState } from 'react';
import { projektInfo, type Daten, type PaketInfo } from '../data/abfragen';
import { aendere, lege, loesche } from '../data/store';
import { neuerKontakt } from '../data/aktionen';
import { fristText, heute } from '../model/fristen';
import {
  BEZUG_LABEL,
  GEBAEUDEART_LABEL,
  LEISTUNGSARTEN,
  PROJEKT_STATUS,
  VORHABEN,
  type Aufgabe,
  type Bezug,
  type Foerderung,
  type Projekt,
} from '../model/types';
import { Datum, DatumBadge, Feld, Fortschritt, Text, gehe } from '../ui';

export function ProjektDetail({ d, id }: { d: Daten; id: string }) {
  const projekt = d.projekte.find((p) => p.id === id);
  const [reiter, setReiter] = useState<'ablauf' | 'daten' | 'foerderung' | 'notizen'>('ablauf');
  if (!projekt) return <p className="leer">Projekt nicht gefunden.</p>;
  const info = projektInfo(d, projekt);
  const setz = (patch: Partial<Projekt>) => aendere<Projekt>('projekte', projekt.id, patch);
  const foerderungen = d.foerderungen.filter((f) => f.projektId === projekt.id);

  return (
    <div className="seite">
      <a href="#/projekte" className="zurueck">
        ← Projekte
      </a>
      <div className="kopf">
        <div>
          <div className="leise">
            {projekt.nummer} · {projekt.vorlageName} · {projekt.leistungsart}
            {projekt.vorhaben && ` · ${projekt.vorhaben}`}
            {projekt.gebaeudeart && ` · ${projekt.gebaeudeart}`}
          </div>
          <h1 className="editierbar">
            <Text wert={projekt.titel} onSpeichern={(v) => setz({ titel: v })} />
          </h1>
        </div>
        <div className="kopf-rechts">
          <Fortschritt erledigt={info.gesamt - info.offen} gesamt={info.gesamt} />
          <select value={projekt.status} onChange={(e) => setz({ status: e.target.value as any })}>
            {PROJEKT_STATUS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <section className="karte bezug">
        {(['S', 'Z', 'F'] as Bezug[]).map((b) => (
          <Feld key={b} label={BEZUG_LABEL[b]}>
            <Datum wert={projekt.bezugsdaten?.[b]} onSpeichern={(v) => setz({ bezugsdaten: { ...projekt.bezugsdaten, [b]: v } })} />
          </Feld>
        ))}
        <p className="leise klein">Fristen der Arbeitspakete rechnen sich aus diesen Daten. Fehlt ein Datum, bleibt die Frist offen.</p>
      </section>

      <div className="reiter">
        {(
          [
            ['ablauf', 'Ablauf'],
            ['daten', 'Projektdaten'],
            ['foerderung', `Förderungen (${foerderungen.length})`],
            ['notizen', 'Notizen'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} className={reiter === k ? 'aktiv' : ''} onClick={() => setReiter(k)}>
            {l}
          </button>
        ))}
      </div>

      {reiter === 'ablauf' && <Ablauf d={d} projekt={projekt} pakete={info.pakete} />}
      {reiter === 'daten' && <Projektdaten d={d} projekt={projekt} setz={setz} />}
      {reiter === 'foerderung' && <Foerderungen projekt={projekt} liste={foerderungen} />}
      {reiter === 'notizen' && (
        <section className="karte">
          <Text mehrzeilig wert={projekt.notiz} onSpeichern={(v) => setz({ notiz: v })} placeholder="Projektnotiz, Telefonnotizen …" />
        </section>
      )}
    </div>
  );
}

function Ablauf({ d, projekt, pakete }: { d: Daten; projekt: Projekt; pakete: PaketInfo[] }) {
  const [alleZeigen, setAlleZeigen] = useState(false);
  const inaktivePakete = d.pakete.filter((p) => p.projektId === projekt.id && !p.aktiv).sort((a, b) => a.pos - b.pos);
  return (
    <>
      <div className="leiste">
        <label className="schalter">
          <input type="checkbox" checked={alleZeigen} onChange={(e) => setAlleZeigen(e.target.checked)} /> abgewählte optionale Aufgaben zeigen
        </label>
      </div>
      {pakete.map((pi) => (
        <PaketKarte key={pi.paket.id} d={d} projekt={projekt} pi={pi} alleZeigen={alleZeigen} />
      ))}
      {inaktivePakete.length > 0 && (
        <section className="karte gedimmt">
          <h3>Optionale Pakete (nicht gewählt)</h3>
          {inaktivePakete.map((p) => (
            <div key={p.id} className="zeile">
              <span className="haupt">{p.titel}</span>
              <button onClick={() => aendere('pakete', p.id, { aktiv: true })}>hinzunehmen</button>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

function PaketKarte({ d, projekt, pi, alleZeigen }: { d: Daten; projekt: Projekt; pi: PaketInfo; alleZeigen: boolean }) {
  const [neu, setNeu] = useState('');
  const [fristBearbeiten, setFristBearbeiten] = useState(false);
  const p = pi.paket;
  const inaktive = d.aufgaben.filter((a) => a.paketId === p.id && !a.aktiv);
  const neueAufgabe = async () => {
    if (!neu.trim()) return;
    await lege<Aufgabe>('aufgaben', {
      projektId: projekt.id,
      paketId: p.id,
      pos: pi.aufgaben.length + inaktive.length,
      text: neu.trim(),
      optional: false,
      aktiv: true,
      kunde: false,
    });
    setNeu('');
  };
  return (
    <section className={`karte paket ${pi.erledigt ? 'erledigt' : ''}`}>
      <div className="paketkopf">
        <h3>
          {p.titel}
          {p.art === 'FRIST' && <span className="tag frist">FRIST</span>}
          {p.optional && <span className="tag">optional</span>}
        </h3>
        <div className="paketfrist">
          <DatumBadge datum={pi.frist.datum} text={pi.frist.datum ? undefined : pi.frist.offenWeil ?? 'ohne Frist'} />
          <button className="klein" onClick={() => setFristBearbeiten(!fristBearbeiten)} title="Frist anpassen">
            ✎
          </button>
        </div>
      </div>
      {fristBearbeiten && (
        <div className="fristbearbeiten">
          <span className="leise">Vorlage: {fristText(p.frist)}</span>
          <Feld label="Datum manuell">
            <Datum wert={p.fristManuell} onSpeichern={(v) => aendere('pakete', p.id, { fristManuell: v })} />
          </Feld>
          {p.optional && (
            <button onClick={() => aendere('pakete', p.id, { aktiv: false })} className="klein">
              Paket abwählen
            </button>
          )}
        </div>
      )}
      {pi.aufgaben.map((a) => (
        <AufgabeEintrag key={a.id} a={a} />
      ))}
      {alleZeigen &&
        inaktive.map((a) => (
          <div key={a.id} className="zeile gedimmt">
            <span className="haupt">{a.text}</span>
            <button className="klein" onClick={() => aendere('aufgaben', a.id, { aktiv: true })}>
              aufnehmen
            </button>
          </div>
        ))}
      <div className="zeile neu">
        <input placeholder="Aufgabe hinzufügen …" value={neu} onChange={(e) => setNeu(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && neueAufgabe()} />
      </div>
    </section>
  );
}

function AufgabeEintrag({ a }: { a: Aufgabe }) {
  const [offen, setOffen] = useState(false);
  return (
    <div className={`aufgabe-eintrag ${a.erledigtAm ? 'fertig' : ''}`}>
      <div className="zeile">
        <input
          type="checkbox"
          checked={!!a.erledigtAm}
          onChange={(e) => aendere('aufgaben', a.id, { erledigtAm: e.target.checked ? heute() : undefined })}
        />
        <span className="haupt" onClick={() => setOffen(!offen)}>
          {a.text}
          {a.kunde && <span className="tag kunde">Kund:in</span>}
          {a.wartetAufKunde && <span className="tag warte">wartet auf Kund:in</span>}
          {a.optional && <span className="tag">optional</span>}
          {a.faelligManuell && <DatumBadge datum={a.faelligManuell} />}
          {a.hinweis && <small className="hinweis">ⓘ {a.hinweis}</small>}
        </span>
      </div>
      {offen && (
        <div className="details">
          <label className="schalter">
            <input type="checkbox" checked={!!a.wartetAufKunde} onChange={(e) => aendere('aufgaben', a.id, { wartetAufKunde: e.target.checked })} /> wartet
            auf Kund:in
          </label>
          <Feld label="Fällig (abweichend)">
            <Datum wert={a.faelligManuell} onSpeichern={(v) => aendere('aufgaben', a.id, { faelligManuell: v })} />
          </Feld>
          <Feld label="Text">
            <Text wert={a.text} onSpeichern={(v) => aendere('aufgaben', a.id, { text: v })} />
          </Feld>
          <Feld label="Notiz">
            <Text mehrzeilig wert={a.notiz} onSpeichern={(v) => aendere('aufgaben', a.id, { notiz: v })} />
          </Feld>
          <div className="knoepfe">
            {a.optional && <button onClick={() => aendere('aufgaben', a.id, { aktiv: false })}>abwählen</button>}
            <button className="gefahr" onClick={() => confirm('Aufgabe löschen?') && loesche('aufgaben', a.id)}>
              löschen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Projektdaten({ d, projekt, setz }: { d: Daten; projekt: Projekt; setz: (p: Partial<Projekt>) => void }) {
  const g = projekt.gebaeude ?? {};
  const setG = (patch: Partial<NonNullable<Projekt['gebaeude']>>) => setz({ gebaeude: { ...g, ...patch } });
  return (
    <section className="karte raster">
      <Feld label="Projektnummer">
        <Text wert={projekt.nummer} onSpeichern={(v) => setz({ nummer: v })} />
      </Feld>
      <Feld label="Leistungsart">
        <select value={projekt.leistungsart} onChange={(e) => setz({ leistungsart: e.target.value as any })}>
          {LEISTUNGSARTEN.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </Feld>
      <Feld label="Vorhaben">
        <select value={projekt.vorhaben ?? ''} onChange={(e) => setz({ vorhaben: (e.target.value || undefined) as any })}>
          <option value="">–</option>
          {VORHABEN.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </Feld>
      <Feld label="Gebäudeart">
        <select value={projekt.gebaeudeart ?? ''} onChange={(e) => setz({ gebaeudeart: (e.target.value || undefined) as any })}>
          <option value="">–</option>
          {Object.entries(GEBAEUDEART_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </Feld>
      <Feld label="Rechtsgrundlage / Programm">
        <Text wert={projekt.rechtsgrundlage} onSpeichern={(v) => setz({ rechtsgrundlage: v })} />
      </Feld>
      <Feld label="Kontakt">
        <div className="mit-knopf">
          <select value={projekt.kontaktId ?? ''} onChange={(e) => setz({ kontaktId: e.target.value || undefined })}>
            <option value="">–</option>
            {d.kontakte
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
          </select>
          <button
            onClick={async () => {
              const n = prompt('Name des neuen Kontakts');
              if (n) setz({ kontaktId: await neuerKontakt(n) });
            }}
          >
            +
          </button>
          {projekt.kontaktId && <button onClick={() => gehe(`kontakte/${projekt.kontaktId}`)}>öffnen</button>}
        </div>
      </Feld>
      <Feld label="Gebäude: Straße">
        <Text wert={g.strasse} onSpeichern={(v) => setG({ strasse: v })} />
      </Feld>
      <Feld label="PLZ">
        <Text wert={g.plz} onSpeichern={(v) => setG({ plz: v })} />
      </Feld>
      <Feld label="Ort">
        <Text wert={g.ort} onSpeichern={(v) => setG({ ort: v })} />
      </Feld>
      <Feld label="Baujahr">
        <Text wert={g.baujahr} onSpeichern={(v) => setG({ baujahr: v })} />
      </Feld>
      <Feld label="OneDrive-Ordner (relativ)">
        <div className="mit-knopf">
          <Text wert={projekt.ordner} onSpeichern={(v) => setz({ ordner: v })} placeholder="Projekte/2026/261201 Müller Wärmeschutznachweis" />
          {projekt.ordner && <button onClick={() => navigator.clipboard.writeText(projekt.ordner!)}>kopieren</button>}
        </div>
      </Feld>
      <div className="knoepfe">
        <button
          className="gefahr"
          onClick={() => {
            if (confirm('Projekt löschen? Es verschwindet auf allen Geräten.')) {
              loesche('projekte', projekt.id);
              gehe('projekte');
            }
          }}
        >
          Projekt löschen
        </button>
      </div>
    </section>
  );
}

function Foerderungen({ projekt, liste }: { projekt: Projekt; liste: Foerderung[] }) {
  return (
    <>
      {liste.map((f) => {
        const s = (p: Partial<Foerderung>) => aendere<Foerderung>('foerderungen', f.id, p);
        return (
          <section key={f.id} className="karte raster">
            <Feld label="Programm">
              <Text wert={f.programm} onSpeichern={(v) => s({ programm: v })} />
            </Feld>
            <Feld label="Antrags-/Vorgangsnummer">
              <Text wert={f.antragsnummer} onSpeichern={(v) => s({ antragsnummer: v })} />
            </Feld>
            <Feld label="Antrag gestellt">
              <Datum wert={f.antragGestellt} onSpeichern={(v) => s({ antragGestellt: v })} />
            </Feld>
            <Feld label="Zusage / Bescheid">
              <Datum
                wert={f.zusage}
                onSpeichern={(v) => {
                  s({ zusage: v });
                  if (v && !projekt.bezugsdaten?.Z && confirm('Datum auch als Bezugsdatum „Zusage“ für die Fristen übernehmen?'))
                    aendere<Projekt>('projekte', projekt.id, { bezugsdaten: { ...projekt.bezugsdaten, Z: v } });
                }}
              />
            </Feld>
            <Feld label="Bewilligungsende">
              <Datum wert={f.bewilligungsende} onSpeichern={(v) => s({ bewilligungsende: v })} />
            </Feld>
            <Feld label="Verwendungsnachweis eingereicht">
              <Datum wert={f.verwendungsnachweis} onSpeichern={(v) => s({ verwendungsnachweis: v })} />
            </Feld>
            <Feld label="Auszahlung">
              <Datum wert={f.auszahlung} onSpeichern={(v) => s({ auszahlung: v })} />
            </Feld>
            <Feld label="Betrag">
              <Text wert={f.betrag} onSpeichern={(v) => s({ betrag: v })} />
            </Feld>
            <Feld label="Notiz">
              <Text mehrzeilig wert={f.notiz} onSpeichern={(v) => s({ notiz: v })} />
            </Feld>
            <div className="knoepfe">
              <button className="gefahr" onClick={() => confirm('Förderung entfernen?') && loesche('foerderungen', f.id)}>
                entfernen
              </button>
            </div>
          </section>
        );
      })}
      <button className="knopf" onClick={() => lege<Foerderung>('foerderungen', { projektId: projekt.id, programm: projekt.rechtsgrundlage ?? '' })}>
        + Förderung hinzufügen
      </button>
      {liste.length === 0 && <p className="leise">Keine Förderung, z. B. bei reinen Wärmeschutznachweisen.</p>}
    </>
  );
}
