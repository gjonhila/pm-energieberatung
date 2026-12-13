import { useRef } from 'react';
import type { Daten } from '../data/abfragen';
import { aendere, aendereViele } from '../data/store';
import { herunterladen } from '../data/aktionen';
import { exportiereV1, importiereV1 } from '../model/vorlagen';
import { fristText } from '../model/fristen';
import { GEBAEUDEART_LABEL, LEISTUNGSARTEN, VORHABEN, type Einheit, type Bezug, type Vorlage, type VorlagePaket } from '../model/types';
import { Feld, Text } from '../ui';

export function Vorlagen({ d }: { d: Daten }) {
  const datei = useRef<HTMLInputElement>(null);
  const gruppen = LEISTUNGSARTEN.map((l) => [l, d.vorlagen.filter((v) => v.leistungsart === l)] as const).filter(([, v]) => v.length);
  const importieren = async (f: File) => {
    try {
      const neu = importiereV1(JSON.parse(await f.text()));
      const vorhandene = new Set(d.vorlagen.map((v) => v.id));
      const ueber = neu.filter((v) => vorhandene.has(v.id)).length;
      if (!confirm(`${neu.length} Vorlagen importieren? ${ueber} davon ersetzen vorhandene mit gleicher Kennung.`)) return;
      await aendereViele(neu.map(({ id, ...p }) => ({ t: 'vorlagen' as const, id, p: p as any })));
    } catch (e: any) {
      alert(e.message);
    }
  };
  return (
    <div className="seite">
      <div className="kopf">
        <h1>Vorlagen</h1>
        <div className="knoepfe">
          <button onClick={() => datei.current?.click()}>Importieren …</button>
          <button onClick={() => herunterladen(`vorlagen-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportiereV1(d.vorlagen), null, 2))}>
            Exportieren
          </button>
          <input ref={datei} type="file" accept=".json" hidden onChange={(e) => e.target.files?.[0] && importieren(e.target.files[0])} />
        </div>
      </div>
      <p className="untertitel">Startbestand: 14 aus Grundsteine überarbeitete Vorlagen (Stand 13.12.2026) und ein Entwurf für Nachweise im Bestand.</p>
      {gruppen.map(([l, vs]) => (
        <section key={l} className="karte">
          <h2>{l}</h2>
          {vs
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((v) => (
              <a key={v.id} className="zeile" href={`#/vorlagen/${v.id}`}>
                <span className="haupt">
                  {v.name} {v.entwurf && <span className="tag warte">Entwurf</span>}
                  {v.pruefen.length > 0 && <span className="tag">zu prüfen</span>}
                  <small>
                    {[v.rechtsgrundlage || v.foerderweg, v.vorhaben.join('/'), v.gebaeudearten.join('/')].filter(Boolean).join(' · ')}
                  </small>
                </span>
                <span className="leise">{v.pakete.length} Pakete</span>
              </a>
            ))}
        </section>
      ))}
    </div>
  );
}

function liste<T>(arr: T[], i: number, neu: T | null): T[] {
  const a = arr.slice();
  if (neu === null) a.splice(i, 1);
  else a[i] = neu;
  return a;
}

export function VorlageDetail({ d, id }: { d: Daten; id: string }) {
  const v = d.vorlagen.find((x) => x.id === id);
  if (!v) return <p className="leer">Vorlage nicht gefunden.</p>;
  const s = (p: Partial<Vorlage>) => aendere('vorlagen', v.id, p as any);
  const setPaket = (i: number, p: VorlagePaket | null) => s({ pakete: liste(v.pakete, i, p) });
  const umschalten = <T,>(arr: T[], x: T) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);
  const benutzt = d.projekte.filter((p) => p.vorlageId === v.id).length;

  return (
    <div className="seite">
      <a href="#/vorlagen" className="zurueck">
        ← Vorlagen
      </a>
      <div className="kopf">
        <h1 className="editierbar">
          <Text wert={v.name} onSpeichern={(x) => s({ name: x })} />
        </h1>
        <a className="knopf primaer" href={`#/neu/${v.id}`}>
          Projekt aus Vorlage
        </a>
      </div>
      <p className="leise">
        In {benutzt} Projekten verwendet. Änderungen wirken nur auf neue Projekte. {v.quelle && `Quelle: ${v.quelle}.`}
      </p>
      {v.pruefen.length > 0 && (
        <div className="hinweisbox">
          <b>Zu prüfen:</b>
          <ul>
            {v.pruefen.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      <section className="karte raster">
        <Feld label="Beschreibung">
          <Text mehrzeilig wert={v.beschreibung} onSpeichern={(x) => s({ beschreibung: x })} />
        </Feld>
        <Feld label="Leistungsart">
          <select value={v.leistungsart} onChange={(e) => s({ leistungsart: e.target.value as any })}>
            {LEISTUNGSARTEN.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </Feld>
        <Feld label="Gruppe">
          <Text wert={v.gruppe} onSpeichern={(x) => s({ gruppe: x })} />
        </Feld>
        <Feld label="Rechtsgrundlage / Programm">
          <Text wert={v.rechtsgrundlage} onSpeichern={(x) => s({ rechtsgrundlage: x })} />
        </Feld>
        <Feld label="Passt für Vorhaben">
          <div className="chips">
            {VORHABEN.map((x) => (
              <label key={x} className="schalter">
                <input type="checkbox" checked={v.vorhaben.includes(x)} onChange={() => s({ vorhaben: umschalten(v.vorhaben, x) })} /> {x}
              </label>
            ))}
          </div>
        </Feld>
        <Feld label="Gebäudeart">
          <div className="chips">
            {(Object.keys(GEBAEUDEART_LABEL) as (keyof typeof GEBAEUDEART_LABEL)[]).map((x) => (
              <label key={x} className="schalter">
                <input type="checkbox" checked={v.gebaeudearten.includes(x)} onChange={() => s({ gebaeudearten: umschalten(v.gebaeudearten, x) })} /> {x}
              </label>
            ))}
          </div>
        </Feld>
      </section>

      <h2>Arbeitspakete</h2>
      {v.pakete.map((p, pi) => (
        <section key={pi} className="karte paket">
          <div className="paketkopf">
            <h3 className="editierbar">
              <Text wert={p.paket} onSpeichern={(x) => setPaket(pi, { ...p, paket: x })} />
            </h3>
            <span className="leise">{fristText(p.frist)}</span>
          </div>
          <div className="leiste klein">
            <input
              type="number"
              className="zahl"
              value={p.frist?.wert ?? ''}
              placeholder="Frist"
              onChange={(e) =>
                setPaket(pi, { ...p, frist: e.target.value === '' ? null : { einheit: 'Tage', bezug: 'S', ...p.frist, wert: Number(e.target.value) } })
              }
            />
            <select value={p.frist?.einheit ?? 'Tage'} onChange={(e) => p.frist && setPaket(pi, { ...p, frist: { ...p.frist, einheit: e.target.value as Einheit } })}>
              <option>Tage</option>
              <option>Wochen</option>
              <option>Monate</option>
            </select>
            <select value={p.frist?.bezug ?? 'S'} onChange={(e) => p.frist && setPaket(pi, { ...p, frist: { ...p.frist, bezug: e.target.value as Bezug } })}>
              <option value="S">nach Projektstart</option>
              <option value="Z">nach Zusage</option>
              <option value="F">nach Fertigstellung</option>
            </select>
            <label className="schalter">
              <input type="checkbox" checked={p.art === 'FRIST'} onChange={(e) => setPaket(pi, { ...p, art: e.target.checked ? 'FRIST' : null })} /> FRIST
            </label>
            <label className="schalter">
              <input type="checkbox" checked={p.optional} onChange={(e) => setPaket(pi, { ...p, optional: e.target.checked })} /> optional
            </label>
            <button className="klein" disabled={pi === 0} onClick={() => s({ pakete: tausche(v.pakete, pi, pi - 1) })}>
              ↑
            </button>
            <button className="klein" disabled={pi === v.pakete.length - 1} onClick={() => s({ pakete: tausche(v.pakete, pi, pi + 1) })}>
              ↓
            </button>
            <button className="klein gefahr" onClick={() => confirm('Paket entfernen?') && setPaket(pi, null)}>
              entfernen
            </button>
          </div>
          {p.aufgaben.map((a, ai) => (
            <div key={ai} className="zeile">
              <span className="haupt">
                <Text wert={a.text} onSpeichern={(x) => setPaket(pi, { ...p, aufgaben: liste(p.aufgaben, ai, { ...a, text: x }) })} />
              </span>
              <label className="schalter">
                <input type="checkbox" checked={!!a.optional} onChange={(e) => setPaket(pi, { ...p, aufgaben: liste(p.aufgaben, ai, { ...a, optional: e.target.checked }) })} />{' '}
                optional
              </label>
              <label className="schalter">
                <input type="checkbox" checked={!!a.kunde} onChange={(e) => setPaket(pi, { ...p, aufgaben: liste(p.aufgaben, ai, { ...a, kunde: e.target.checked }) })} /> Kund:in
              </label>
              <button className="klein gefahr" onClick={() => setPaket(pi, { ...p, aufgaben: liste(p.aufgaben, ai, null) })}>
                ×
              </button>
            </div>
          ))}
          <button className="klein" onClick={() => setPaket(pi, { ...p, aufgaben: [...p.aufgaben, { text: 'Neue Aufgabe' }] })}>
            + Aufgabe
          </button>
        </section>
      ))}
      <button
        className="knopf"
        onClick={() => s({ pakete: [...v.pakete, { paket: 'Neues Paket', frist: { wert: 14, einheit: 'Tage', bezug: 'S' }, art: null, optional: false, aufgaben: [] }] })}
      >
        + Arbeitspaket
      </button>
    </div>
  );
}

function tausche<T>(arr: T[], i: number, j: number): T[] {
  const a = arr.slice();
  [a[i], a[j]] = [a[j], a[i]];
  return a;
}
