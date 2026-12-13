import { useState } from 'react';
import type { Daten } from '../data/abfragen';
import { aendere, lege, loesche } from '../data/store';
import type { Kontakt } from '../model/types';
import { Feld, Text, gehe } from '../ui';

export function Kontakte({ d, id }: { d: Daten; id?: string }) {
  const [suche, setSuche] = useState('');
  const k = id ? d.kontakte.find((x) => x.id === id) : undefined;
  if (k) return <KontaktDetail d={d} k={k} />;
  const liste = d.kontakte
    .filter((k) => `${k.name} ${k.firma ?? ''} ${k.adresse?.ort ?? ''}`.toLowerCase().includes(suche.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="seite">
      <div className="kopf">
        <h1>Kontakte</h1>
        <button
          className="knopf primaer"
          onClick={async () => {
            const n = prompt('Name');
            if (n) gehe(`kontakte/${await lege<Kontakt>('kontakte', { name: n })}`);
          }}
        >
          + Kontakt
        </button>
      </div>
      <div className="leiste">
        <input placeholder="Suchen …" value={suche} onChange={(e) => setSuche(e.target.value)} />
      </div>
      <section className="karte">
        {liste.length === 0 && <p className="leer">Keine Kontakte.</p>}
        {liste.map((k) => (
          <a key={k.id} className="zeile" href={`#/kontakte/${k.id}`}>
            <span className="haupt">
              {k.name}
              <small>{[k.firma, k.adresse?.ort, k.telefon].filter(Boolean).join(' · ')}</small>
            </span>
            <span className="leise">{d.projekte.filter((p) => p.kontaktId === k.id).length} Projekte</span>
          </a>
        ))}
      </section>
    </div>
  );
}

function KontaktDetail({ d, k }: { d: Daten; k: Kontakt }) {
  const s = (p: Partial<Kontakt>) => aendere<Kontakt>('kontakte', k.id, p);
  const a = k.adresse ?? {};
  return (
    <div className="seite">
      <a href="#/kontakte" className="zurueck">
        ← Kontakte
      </a>
      <h1 className="editierbar">
        <Text wert={k.name} onSpeichern={(v) => s({ name: v })} />
      </h1>
      <section className="karte raster">
        <Feld label="Firma">
          <Text wert={k.firma} onSpeichern={(v) => s({ firma: v })} />
        </Feld>
        <Feld label="E-Mail">
          <Text typ="email" wert={k.email} onSpeichern={(v) => s({ email: v })} />
        </Feld>
        <Feld label="Telefon">
          <Text typ="tel" wert={k.telefon} onSpeichern={(v) => s({ telefon: v })} />
        </Feld>
        <Feld label="Straße">
          <Text wert={a.strasse} onSpeichern={(v) => s({ adresse: { ...a, strasse: v } })} />
        </Feld>
        <Feld label="PLZ">
          <Text wert={a.plz} onSpeichern={(v) => s({ adresse: { ...a, plz: v } })} />
        </Feld>
        <Feld label="Ort">
          <Text wert={a.ort} onSpeichern={(v) => s({ adresse: { ...a, ort: v } })} />
        </Feld>
        <Feld label="Notiz">
          <Text mehrzeilig wert={k.notiz} onSpeichern={(v) => s({ notiz: v })} />
        </Feld>
      </section>
      <section className="karte">
        <h2>Projekte</h2>
        {d.projekte
          .filter((p) => p.kontaktId === k.id)
          .map((p) => (
            <a key={p.id} className="zeile" href={`#/projekt/${p.id}`}>
              <span className="haupt">
                {p.nummer} · {p.titel}
                <small>{p.status}</small>
              </span>
            </a>
          ))}
      </section>
      <button
        className="gefahr"
        onClick={() => {
          if (confirm('Kontakt löschen?')) {
            loesche('kontakte', k.id);
            gehe('kontakte');
          }
        }}
      >
        Kontakt löschen
      </button>
    </div>
  );
}
