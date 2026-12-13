// Transport über einen lokalen Ordner (z. B. im OneDrive-Ordner auf Mac/Windows).
// Nutzt die File System Access API (Edge, Chrome; nicht Safari/iOS).
import { getMeta, setMeta } from '../data/db';
import type { Transport } from './transport';

export const ordnerZugriffMoeglich = () => typeof (window as any).showDirectoryPicker === 'function';

export async function waehleOrdner(): Promise<FileSystemDirectoryHandle> {
  const h: FileSystemDirectoryHandle = await (window as any).showDirectoryPicker({ id: 'pm-sync', mode: 'readwrite' });
  await setMeta('syncOrdner', h);
  return h;
}

export async function gespeicherterOrdner(): Promise<FileSystemDirectoryHandle | undefined> {
  return getMeta<FileSystemDirectoryHandle | undefined>('syncOrdner', undefined);
}

/** Berechtigung prüfen bzw. anfragen (nach Neustart des Browsers nötig, nur per Klick). */
export async function berechtigung(h: FileSystemDirectoryHandle, fragen: boolean): Promise<boolean> {
  const opts = { mode: 'readwrite' };
  const hh = h as any;
  if ((await hh.queryPermission(opts)) === 'granted') return true;
  if (!fragen) return false;
  return (await hh.requestPermission(opts)) === 'granted';
}

export class OrdnerTransport implements Transport {
  name = 'Lokaler OneDrive-Ordner';
  constructor(private wurzel: FileSystemDirectoryHandle) {}

  private async ordner(pfad: string, anlegen: boolean): Promise<FileSystemDirectoryHandle | null> {
    let h = this.wurzel;
    for (const teil of pfad.split('/').filter(Boolean)) {
      try {
        h = await h.getDirectoryHandle(teil, { create: anlegen });
      } catch (e: any) {
        if (e?.name === 'NotFoundError') return null;
        throw e;
      }
    }
    return h;
  }

  async liste(pfad: string) {
    const h = await this.ordner(pfad, false);
    if (!h) return [];
    const out: { name: string; ordner: boolean }[] = [];
    for await (const [name, e] of (h as any).entries()) out.push({ name, ordner: e.kind === 'directory' });
    return out;
  }

  async lies(pfad: string) {
    const teile = pfad.split('/');
    const datei = teile.pop()!;
    const h = await this.ordner(teile.join('/'), false);
    if (!h) throw new Error('nicht gefunden: ' + pfad);
    return (await (await h.getFileHandle(datei)).getFile()).text();
  }

  async schreibe(pfad: string, inhalt: string) {
    const teile = pfad.split('/');
    const datei = teile.pop()!;
    const h = (await this.ordner(teile.join('/'), true))!;
    const fh = await h.getFileHandle(datei, { create: true });
    const w = await (fh as any).createWritable();
    await w.write(inhalt);
    await w.close();
  }
}
