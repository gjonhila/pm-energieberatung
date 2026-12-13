import { useEffect, useState, type ReactNode } from 'react';
import { ampel, formatDatum } from './model/fristen';

export function useRoute(): string[] {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const h = () => setHash(location.hash);
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
}

export const gehe = (pfad: string) => {
  location.hash = '#/' + pfad;
};

export function DatumBadge({ datum, text }: { datum?: string; text?: string }) {
  const a = ampel(datum);
  return <span className={`badge ampel-${a}`}>{text ?? (datum ? formatDatum(datum) : 'offen')}</span>;
}

export function Feld({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="feld">
      <span>{label}</span>
      {children}
    </label>
  );
}

/** Eingabe, die erst beim Verlassen speichert (vermeidet eine Op pro Tastendruck). */
export function Text({
  wert,
  onSpeichern,
  mehrzeilig,
  placeholder,
  typ = 'text',
}: {
  wert?: string;
  onSpeichern: (v: string) => void;
  mehrzeilig?: boolean;
  placeholder?: string;
  typ?: string;
}) {
  const [v, setV] = useState(wert ?? '');
  useEffect(() => setV(wert ?? ''), [wert]);
  const speichern = () => {
    if ((wert ?? '') !== v) onSpeichern(v);
  };
  return mehrzeilig ? (
    <textarea value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={speichern} rows={4} />
  ) : (
    <input
      type={typ}
      value={v}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onBlur={speichern}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  );
}

export function Datum({ wert, onSpeichern }: { wert?: string; onSpeichern: (v: string | undefined) => void }) {
  return <input type="date" value={wert ?? ''} onChange={(e) => onSpeichern(e.target.value || undefined)} />;
}

export function Fortschritt({ erledigt, gesamt }: { erledigt: number; gesamt: number }) {
  const p = gesamt ? Math.round((erledigt / gesamt) * 100) : 0;
  return (
    <span className="fortschritt" title={`${erledigt} von ${gesamt} Aufgaben erledigt`}>
      <span className="balken">
        <span style={{ width: `${p}%` }} />
      </span>
      <span className="zahl">{p} %</span>
    </span>
  );
}
