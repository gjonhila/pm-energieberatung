import 'fake-indexeddb/auto';
import { describe, expect, it, beforeEach } from 'vitest';
import { addiere, paketFrist, ampel } from '../src/model/fristen';
import { startVorlagen } from '../src/model/vorlagen';
import { PmDb, setzeDb, db } from '../src/data/db';
import { aendere, lege } from '../src/data/store';
import { synchronisiere } from '../src/sync/engine';
import { SpeicherTransport } from '../src/sync/transport';
import { projektAusVorlage } from '../src/data/aktionen';
import * as storeMod from '../src/data/store';

describe('Fristen', () => {
  it('rechnet Tage und Monate, kappt Monatsende', () => {
    expect(addiere('2026-01-31', 1, 'Monate')).toBe('2026-02-28');
    expect(addiere('2026-12-13', 19, 'Tage')).toBe('2027-01-01');
    expect(addiere('2026-07-21', 36, 'Monate')).toBe('2029-07-21');
  });
  it('Frist relativ zur Zusage bleibt offen ohne Datum', () => {
    const f = { frist: { wert: 36, einheit: 'Monate' as const, bezug: 'Z' as const } };
    expect(paketFrist(f, { bezugsdaten: { S: '2026-01-01' } }).offenWeil).toMatch(/Zusage/);
    expect(paketFrist(f, { bezugsdaten: { Z: '2026-03-15' } }).datum).toBe('2029-03-15');
    expect(paketFrist({ ...f, fristManuell: '2027-01-01' }, { bezugsdaten: {} }).datum).toBe('2027-01-01');
  });
  it('Ampel', () => {
    expect(ampel('2026-12-01', '2026-12-13')).toBe('ueberfaellig');
    expect(ampel('2026-12-18', '2026-12-13')).toBe('bald');
    expect(ampel('2027-01-30', '2026-12-13')).toBe('ok');
  });
});

describe('Vorlagen', () => {
  it('importiert 14 Vorlagen plus Entwurf Bestand, mit Leistungsart', () => {
    const v = startVorlagen();
    expect(v).toHaveLength(15);
    expect(v.find((x) => x.id === 'wsn')!.leistungsart).toBe('Nachweis');
    expect(v.find((x) => x.id === 'beg-em')!.leistungsart).toBe('Förderung');
    expect(v.find((x) => x.id === 'wsn-bestand')!.entwurf).toBe(true);
    expect(v.every((x) => x.pakete.length > 0)).toBe(true);
  });
});

describe('Projektnummer', () => {
  it('JJMMNN, zählt je Monat', async () => {
    const d = new PmDb('test-nummer');
    setzeDb(d);
    const { naechsteNummer } = await import('../src/data/aktionen');
    expect(await naechsteNummer(new Date(2026, 11, 13))).toBe('261201');
    await d.projekte.put({ id: 'x', nummer: '261201' } as any);
    await d.projekte.put({ id: 'y', nummer: '261107' } as any);
    expect(await naechsteNummer(new Date(2026, 11, 20))).toBe('261202');
    expect(await naechsteNummer(new Date(2027, 0, 2))).toBe('270101');
  });
});

describe('Sync über Änderungsdateien', () => {
  let n = 0;
  beforeEach(() => {
    n++;
  });

  async function alsGeraet(name: string, fn: () => Promise<void>) {
    // Jedes "Gerät" bekommt eine eigene Datenbank und Geräte-ID.
    const d = new PmDb(`test-${name}-${n}`);
    setzeDb(d);
    (storeMod as any).__reset?.();
    await d.meta.put({ key: 'geraetId', value: name });
    await fn();
  }

  it('überträgt Projekt mit Paketen von Mac auf iPhone und führt Feldänderungen zusammen', async () => {
    const t = new SpeicherTransport();
    const vorlage = startVorlagen().find((v) => v.id === 'wsn')!;
    let projektId = '';
    await alsGeraet('mac', async () => {
      projektId = await projektAusVorlage({ vorlage, titel: 'WSN Neubau Test', nummer: '261201', start: '2026-12-13', optionalAn: new Set() });
      const r = await synchronisiere(t, 'Mac');
      expect(r.gesendet).toBeGreaterThan(5);
    });
    await alsGeraet('iphone', async () => {
      const r = await synchronisiere(t, 'iPhone');
      expect(r.empfangen).toBeGreaterThan(5);
      const p = await db.projekte.get(projektId);
      expect(p?.titel).toBe('WSN Neubau Test');
      expect(await db.pakete.where('projektId').equals(projektId).count()).toBe(vorlage.pakete.length);
      await aendere('projekte', projektId, { status: 'wartend' });
      await synchronisiere(t);
    });
    await alsGeraet('mac', async () => {
      await aendere('projekte', projektId, { notiz: 'vom Mac' });
      await synchronisiere(t);
      const p = await db.projekte.get(projektId);
      expect(p?.status).toBe('wartend');
      expect(p?.notiz).toBe('vom Mac');
    });
    expect([...t.dateien.keys()].every((k) => k.startsWith('geraete/'))).toBe(true);
  });

  it('jüngere Änderung gewinnt bei Konflikt im selben Feld', async () => {
    const t = new SpeicherTransport();
    let id = '';
    await alsGeraet('a', async () => {
      id = await lege('kontakte', { name: 'Alt' });
      await synchronisiere(t);
    });
    await alsGeraet('b', async () => {
      await synchronisiere(t);
      await new Promise((r) => setTimeout(r, 5));
      await aendere('kontakte', id, { name: 'Neu von B' });
      await synchronisiere(t);
    });
    await alsGeraet('a', async () => {
      await synchronisiere(t);
      expect((await db.kontakte.get(id))?.name).toBe('Neu von B');
    });
  });
});
