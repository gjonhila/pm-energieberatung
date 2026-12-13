// Transport über Microsoft Graph direkt in OneDrive (funktioniert auch auf iPhone/iPad).
// Voraussetzung: App-Registrierung in Microsoft Entra (Client-ID), Berechtigung Files.ReadWrite.
import { PublicClientApplication, InteractionRequiredAuthError, type AccountInfo } from '@azure/msal-browser';
import type { Transport } from './transport';

export interface GraphEinstellungen {
  clientId: string;
  /** 'consumers' (privates Microsoft-Konto), 'organizations' oder Tenant-ID für OneDrive for Business, 'common' für beides. */
  tenant: string;
  /** Sync-Ordner relativ zum OneDrive-Stamm, z. B. "PM-App/sync". */
  ordner: string;
}

const SCOPES = ['Files.ReadWrite', 'User.Read'];
let msal: Promise<PublicClientApplication> | null = null;
let msalFuer = '';

/** Eine MSAL-Instanz je Client-ID; gleichzeitige Aufrufe teilen sich die Initialisierung. */
function client(e: GraphEinstellungen): Promise<PublicClientApplication> {
  const key = e.clientId + '|' + e.tenant;
  if (!msal || msalFuer !== key) {
    msalFuer = key;
    msal = (async () => {
      const c = new PublicClientApplication({
        auth: {
          clientId: e.clientId,
          authority: `https://login.microsoftonline.com/${e.tenant || 'common'}`,
          redirectUri: location.origin + location.pathname,
        },
        cache: { cacheLocation: 'localStorage' },
      });
      await c.initialize();
      const r = await c.handleRedirectPromise();
      if (r?.account) c.setActiveAccount(r.account);
      return c;
    })();
  }
  return msal;
}

/** Beim App-Start aufrufen, damit eine Anmeldung per Weiterleitung abgeschlossen wird. */
export async function graphStart(e?: GraphEinstellungen) {
  if (e?.clientId) await client(e);
}

export async function graphKonto(e: GraphEinstellungen): Promise<AccountInfo | null> {
  const c = await client(e);
  return c.getAllAccounts()[0] ?? null;
}

export async function graphAnmelden(e: GraphEinstellungen) {
  const c = await client(e);
  await c.loginRedirect({ scopes: SCOPES });
}

export async function graphAbmelden(e: GraphEinstellungen) {
  const c = await client(e);
  const konto = c.getAllAccounts()[0];
  if (konto) await c.logoutRedirect({ account: konto });
}

export class GraphTransport implements Transport {
  name = 'OneDrive (Microsoft Graph)';
  constructor(private e: GraphEinstellungen) {}

  private async token(): Promise<string> {
    const c = await client(this.e);
    const konto = c.getAllAccounts()[0];
    if (!konto) throw new Error('Nicht bei Microsoft angemeldet.');
    try {
      return (await c.acquireTokenSilent({ scopes: SCOPES, account: konto })).accessToken;
    } catch (err) {
      if (err instanceof InteractionRequiredAuthError) {
        await c.acquireTokenRedirect({ scopes: SCOPES, account: konto });
      }
      throw err;
    }
  }

  private url(pfad: string, suffix: string) {
    const voll = [this.e.ordner, pfad].filter(Boolean).join('/').split('/').map(encodeURIComponent).join('/');
    return `https://graph.microsoft.com/v1.0/me/drive/root:/${voll}:${suffix}`;
  }

  /** Jede Anfrage bricht nach 30 s ab, damit ein hängender Aufruf als Fehler sichtbar wird. */
  private async fetch(url: string, init: RequestInit = {}) {
    const token = await mitZeitlimit(this.token(), 30_000, 'Microsoft-Anmeldung (Token)');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30_000);
    try {
      return await fetch(url, { ...init, signal: ctrl.signal, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` } });
    } catch (e: any) {
      if (e?.name === 'AbortError') throw new Error(`OneDrive antwortet nicht (30 s): ${decodeURIComponent(url.split('root:/')[1] ?? url)}`);
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  async liste(pfad: string) {
    const out: { name: string; ordner: boolean }[] = [];
    let url: string | undefined = this.url(pfad, '/children?$select=name,folder,file&$top=999');
    while (url) {
      const r = await this.fetch(url);
      if (r.status === 404) return [];
      if (!r.ok) throw new Error(`OneDrive: ${r.status} ${await r.text()}`);
      const j: any = await r.json();
      for (const it of j.value) out.push({ name: it.name, ordner: !!it.folder });
      url = j['@odata.nextLink'];
    }
    return out;
  }

  async lies(pfad: string) {
    const r = await this.fetch(this.url(pfad, '/content'));
    if (!r.ok) throw new Error(`OneDrive: ${r.status} beim Lesen von ${pfad}`);
    return r.text();
  }

  async schreibe(pfad: string, inhalt: string) {
    const r = await this.fetch(this.url(pfad, '/content'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: inhalt,
    });
    if (!r.ok) throw new Error(`OneDrive: ${r.status} beim Schreiben von ${pfad}`);
  }
}

function mitZeitlimit<T>(p: Promise<T>, ms: number, was: string): Promise<T> {
  return Promise.race([p, new Promise<never>((_, nein) => setTimeout(() => nein(new Error(`${was}: keine Antwort nach ${ms / 1000} s`)), ms))]);
}
