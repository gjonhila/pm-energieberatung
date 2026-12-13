// Hybrid Logical Clock: Zeitstempel, die sich lexikografisch vergleichen lassen
// und auch bei leicht abweichenden Geräteuhren eine eindeutige Reihenfolge ergeben.
// Format: <ms 13-stellig>-<zähler 4-stellig base36>-<geräte-id>

let letzteMs = 0;
let zaehler = 0;
let geraet = 'local';

export function setzeGeraet(id: string) {
  geraet = id;
}

export function jetzt(now = Date.now()): string {
  if (now > letzteMs) {
    letzteMs = now;
    zaehler = 0;
  } else {
    zaehler++;
  }
  return format(letzteMs, zaehler, geraet);
}

/** Uhr nach Empfang eines fremden Zeitstempels vorstellen. */
export function empfange(ts: string) {
  const [ms, z] = ts.split('-');
  const m = Number(ms);
  const c = parseInt(z, 36);
  if (m > letzteMs) {
    letzteMs = m;
    zaehler = c;
  } else if (m === letzteMs && c > zaehler) {
    zaehler = c;
  }
}

function format(ms: number, c: number, g: string) {
  return `${String(ms).padStart(13, '0')}-${c.toString(36).padStart(4, '0')}-${g}`;
}
