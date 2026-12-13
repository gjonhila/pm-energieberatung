import { projektInfo, type Daten } from '../data/abfragen';
import { fristText } from '../model/fristen';
import { DatumBadge } from '../ui';

/** Alle FRIST-Pakete und Förderdaten laufender Projekte (vgl. „Fristen und Anträge“ in Grundsteine). */
export function Fristen({ d }: { d: Daten }) {
  const laufend = d.projekte.filter((p) => p.status === 'aktiv' || p.status === 'wartend');
  const zeilen: { datum?: string; titel: string; detail: string; projektId: string; nr: string; projekt: string }[] = [];
  for (const p of laufend) {
    const i = projektInfo(d, p);
    for (const pi of i.pakete) {
      if (pi.paket.art !== 'FRIST' || pi.erledigt) continue;
      zeilen.push({
        datum: pi.frist.datum,
        titel: pi.paket.titel,
        detail: pi.frist.offenWeil ?? (pi.frist.manuell ? 'manuell gesetzt' : fristText(pi.paket.frist)),
        projektId: p.id,
        nr: p.nummer,
        projekt: p.titel,
      });
    }
    for (const f of d.foerderungen.filter((f) => f.projektId === p.id)) {
      if (f.bewilligungsende && !f.verwendungsnachweis)
        zeilen.push({ datum: f.bewilligungsende, titel: `Bewilligungsende ${f.programm}`, detail: f.antragsnummer ?? '', projektId: p.id, nr: p.nummer, projekt: p.titel });
    }
  }
  zeilen.sort((a, b) => (a.datum ?? '9999').localeCompare(b.datum ?? '9999'));
  return (
    <div className="seite">
      <h1>Fristen und Anträge</h1>
      <p className="untertitel">Arbeitspakete mit Markierung FRIST und Bewilligungsenden aus den Förderungen.</p>
      <section className="karte">
        <table className="tabelle">
          <thead>
            <tr>
              <th>Datum</th>
              <th>Frist</th>
              <th>Projekt</th>
              <th>Grundlage</th>
            </tr>
          </thead>
          <tbody>
            {zeilen.map((z, i) => (
              <tr key={i} onClick={() => (location.hash = `#/projekt/${z.projektId}`)}>
                <td>
                  <DatumBadge datum={z.datum} />
                </td>
                <td>{z.titel}</td>
                <td>
                  {z.nr} · {z.projekt}
                </td>
                <td className="leise">{z.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {zeilen.length === 0 && <p className="leer">Keine offenen Fristen.</p>}
      </section>
    </div>
  );
}
