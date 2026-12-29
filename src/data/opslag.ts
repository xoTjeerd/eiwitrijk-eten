// Alle gegevens van de app: een document per recept, foto, product, planning en de instellingen.
// Alles staat op dit apparaat (IndexedDB), zodat de app ook zonder internet werkt. Elke wijziging komt
// tegelijk in de wachtrij 'wacht'; sync.ts stuurt die naar Supabase en haalt op wat elders is gewijzigd.
import { DagplanItem, Instellingen, Product, Recept, ReceptIngredient } from '../types';

export type ReceptDoc = Omit<Recept, 'foto_data' | 'ingredienten'> & { ingredienten: Omit<ReceptIngredient, 'product'>[] };
type Soort = 'recept' | 'foto' | 'product' | 'plan' | 'instellingen';

const recepten = new Map<number, ReceptDoc>();
const fotos = new Map<number, string>();
const producten = new Map<number, Product>();
const planning = new Map<number, DagplanItem>();
let instellingen: Instellingen = { fase: 'geen', eiwitdoel_handmatig: false };

let db: IDBDatabase;
const openDb = () => new Promise<IDBDatabase>((ok, fout) => {
  const v = indexedDB.open('eiwitrijk-eten', 2);
  v.onupgradeneeded = () => { for (const n of ['docs', 'wacht', 'meta']) if (!v.result.objectStoreNames.contains(n)) v.result.createObjectStore(n); };
  v.onsuccess = () => ok(v.result);
  v.onerror = () => fout(v.error);
});

// een schrijfactie van meerdere documenten slaagt helemaal of helemaal niet
type Wijziging = { soort: Soort; id: number; data: unknown | null };
const sleutel = (w: { soort: string; id: number }) => `${w.soort}/${w.id}`;
const wacht = new Map<string, number>(); // sleutel -> volgnummer, om te zien of iets tijdens het versturen weer wijzigde
let teller = 1;
let versies: Record<string, string> = {}; // sleutel -> updated_at zoals die op de server staat
let naWijziging = () => {};
export const bijWijziging = (f: () => void) => { naWijziging = f; };

function transactie(doe: (docs: IDBObjectStore, wacht: IDBObjectStore, meta: IDBObjectStore) => void): Promise<void> {
  return new Promise((ok, fout) => {
    const t = db.transaction(['docs', 'wacht', 'meta'], 'readwrite');
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => fout(t.error ?? new Error('Opslaan is niet gelukt'));
    doe(t.objectStore('docs'), t.objectStore('wacht'), t.objectStore('meta'));
  });
}
const zet = (s: IDBObjectStore, w: Wijziging) => { if (w.data === null) s.delete(sleutel(w)); else s.put(w.data, sleutel(w)); };

function inGeheugen(soort: Soort, id: number, data: any) {
  if (soort === 'instellingen') { if (data) instellingen = data; return; }
  const m = ({ recept: recepten, foto: fotos, product: producten, plan: planning } as Record<string, Map<number, any>>)[soort];
  if (!m) return;
  if (data === null) m.delete(id); else m.set(id, data);
}

async function verwerk(w: Wijziging[]) {
  await transactie((docs, wachtrij) => { for (const x of w) { zet(docs, x); wachtrij.put(1, sleutel(x)); } });
  for (const x of w) { inGeheugen(x.soort, x.id, x.data); wacht.set(sleutel(x), teller++); }
  naWijziging();
}

let geladen: Promise<void> | null = null;
export const laadOpslag = () => geladen ??= (async () => {
  db = await openDb();
  await new Promise<void>((ok, fout) => {
    const c = db.transaction('docs').objectStore('docs').openCursor();
    c.onsuccess = () => {
      const r = c.result;
      if (!r) return ok();
      const [soort, id] = String(r.key).split('/');
      inGeheugen(soort as Soort, Number(id), r.value);
      r.continue();
    };
    c.onerror = () => fout(c.error);
  });
  await new Promise<void>((ok, fout) => {
    const t = db.transaction(['wacht', 'meta']), k = t.objectStore('wacht').getAllKeys(), v = t.objectStore('meta').get('versies'), g = t.objectStore('meta').get('gebruiker');
    t.oncomplete = () => { for (const x of k.result) wacht.set(String(x), teller++); versies = v.result ?? {}; gebruiker = g.result; ok(); };
    t.onerror = () => fout(t.error);
  });
})();

// ---- voor sync.ts ----
let gebruiker: string | undefined;
export const lokaleGebruiker = () => gebruiker;
export const aantalWachtend = () => wacht.size;
export const wachtend = () => [...wacht];
export const isAnders = (k: string, versie: string) => versies[k] !== versie && !wacht.has(k);
export function waarde(k: string): unknown | null {
  const [soort, id] = k.split('/'), n = Number(id);
  if (soort === 'instellingen') return instellingen;
  return (({ recept: recepten, foto: fotos, product: producten, plan: planning } as Record<string, Map<number, unknown>>)[soort])?.get(n) ?? null;
}
// verstuurd: van de wachtrij af, behalve als het intussen opnieuw is gewijzigd
export async function isVerstuurd(rijen: { k: string; updated_at: string }[], volg: Map<string, number>) {
  const klaar = rijen.filter(r => wacht.get(r.k) === volg.get(r.k));
  for (const r of rijen) versies[r.k] = r.updated_at;
  for (const r of klaar) wacht.delete(r.k);
  await transactie((_, w, meta) => { for (const r of klaar) w.delete(r.k); meta.put(versies, 'versies'); });
}
const SOORTEN: Soort[] = ['recept', 'foto', 'product', 'plan', 'instellingen'];
export async function neemOver(rijen: { k: string; v: unknown | null; updated_at: string }[]) {
  const w = rijen.filter(r => !wacht.has(r.k)).map(r => { const [soort, id] = r.k.split('/'); return { soort: soort as Soort, id: Number(id), data: r.v ?? null, v: r.updated_at }; })
    .filter(x => SOORTEN.includes(x.soort) && Number.isFinite(x.id));
  for (const x of w) versies[sleutel(x)] = x.v;
  await transactie((docs, _, meta) => { for (const x of w) zet(docs, x); meta.put(versies, 'versies'); });
  for (const x of w) inGeheugen(x.soort, x.id, x.data);
}
function leegGeheugen() {
  recepten.clear(); fotos.clear(); producten.clear(); planning.clear(); wacht.clear(); versies = {};
  instellingen = { fase: 'geen', eiwitdoel_handmatig: false };
}
// andere gebruiker of uitgelogd: niets van de vorige laten staan
export async function maakLeegVoor(id?: string) {
  await transactie((docs, w, meta) => { docs.clear(); w.clear(); meta.clear(); if (id) meta.put(id, 'gebruiker'); });
  leegGeheugen(); gebruiker = id;
}

// ids die ook uniek blijven als er op twee apparaten tegelijk iets wordt toegevoegd
export const nieuwId = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);
export const nu = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

// ---- lezen ----
export const alleRecepten = () => [...recepten.values()];
export const fotoVan = (id: number) => fotos.get(id);
export const alleProducten = () => [...producten.values()];
export const planningOp = (datum: string) => [...planning.values()].filter(p => p.datum === datum).sort((a, b) => a.id - b.id);
export const leesInstellingen = () => instellingen;

export function volledigRecept(id: number): Recept | null {
  const r = recepten.get(id);
  if (!r) return null;
  return {
    ...r, foto_data: fotos.get(id),
    ingredienten: r.ingredienten.map(i => {
      const product = i.product_id ? producten.get(i.product_id) : undefined;
      return { ...i, product_id: product?.id, product };
    }),
  };
}

// ---- schrijven ----
export const bewaarRecept = (r: ReceptDoc, foto?: string | null) =>
  verwerk([{ soort: 'recept', id: r.id, data: r }, ...(foto === undefined ? [] : [{ soort: 'foto' as const, id: r.id, data: foto || null }])]);
export const wisRecept = (id: number) =>
  verwerk([{ soort: 'recept', id, data: null }, { soort: 'foto', id, data: null },
    ...[...planning.values()].filter(p => p.recept_id === id).map(p => ({ soort: 'plan' as const, id: p.id, data: null }))]);
export const bewaarProduct = (p: Product) => verwerk([{ soort: 'product', id: p.id, data: p }]);
export const wisProduct = (id: number) => verwerk([{ soort: 'product', id, data: null }]);
export const bewaarPlan = (p: DagplanItem) => verwerk([{ soort: 'plan', id: p.id, data: p }]);
export const wisPlan = (id: number) => verwerk([{ soort: 'plan', id, data: null }]);
export const bewaarInstellingen = (i: Instellingen) => verwerk([{ soort: 'instellingen', id: 1, data: i }]);

// ---- back-up, zelfde indeling als de Mac-app zodat bestanden in beide apps werken ----
export function maakBackup() {
  const ingredienten: unknown[] = [];
  const rs = alleRecepten().map(({ ingredienten: ing, ...r }) => {
    ing.forEach((i, n) => ingredienten.push({
      id: ingredienten.length + 1, recept_id: r.id, product_id: i.product_id ?? null, omschrijving: i.omschrijving,
      hoeveelheid_gram: i.hoeveelheid_gram ?? null, eiwit_handmatig: i.eiwit_handmatig ?? null, eenheid: i.eenheid ?? null, volgorde: n,
    }));
    return { ...r, bereidingsstappen: JSON.stringify(r.bereidingsstappen), kindvriendelijk: +r.kindvriendelijk, favoriet: +r.favoriet, foto_data: fotos.get(r.id) ?? null };
  });
  return {
    recepten: rs, ingredienten, producten: alleProducten(), dagplanning: [...planning.values()],
    instellingen: [{ id: 1, ...instellingen, eiwitdoel_handmatig: +instellingen.eiwitdoel_handmatig }],
  };
}

const zonderNull = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)) as T;

export async function zetBackupTerug(d: any): Promise<{ recepten: number; producten: number }> {
  if (!Array.isArray(d?.recepten) || !Array.isArray(d?.ingredienten) || !Array.isArray(d?.producten) || !d.recepten.length)
    throw new Error('Dit is geen back-up van Eiwitrijk Eten.');
  const w: Wijziging[] = [], per = new Map<number, any[]>();
  for (const i of d.ingredienten) per.set(i.recept_id, [...(per.get(i.recept_id) ?? []), i]);
  for (const r of d.recepten) {
    if (!Number.isFinite(r?.id) || !r.titel) throw new Error('In de back-up staat een recept zonder titel of nummer.');
    const { foto_data, foto_pad, ...rest } = r;
    const stappen = typeof r.bereidingsstappen === 'string' ? JSON.parse(r.bereidingsstappen || '[]') : r.bereidingsstappen ?? [];
    const ing = (per.get(r.id) ?? []).sort((a, b) => a.volgorde - b.volgorde || a.id - b.id)
      .map(({ id, recept_id, ...i }, n) => ({ ...zonderNull(i), volgorde: n }));
    w.push({ soort: 'recept', id: r.id, data: { ...zonderNull(rest), porties: Math.max(1, r.porties || 1), kindvriendelijk: !!r.kindvriendelijk, favoriet: !!r.favoriet, bereidingsstappen: stappen, ingredienten: ing } });
    if (typeof foto_data === 'string' && foto_data.startsWith('data:image/')) w.push({ soort: 'foto', id: r.id, data: foto_data });
  }
  for (const p of d.producten) w.push({ soort: 'product', id: p.id, data: zonderNull(p) });
  for (const p of d.dagplanning ?? []) w.push({ soort: 'plan', id: p.id, data: p });
  const inst = d.instellingen?.[0];
  if (inst) { const { id, ...rest } = inst; w.push({ soort: 'instellingen', id: 1, data: { fase: 'geen', ...zonderNull(rest), eiwitdoel_handmatig: !!inst.eiwitdoel_handmatig } }); }
  // wat niet in de back-up staat verdwijnt, ook op de server
  const nieuw = new Set(w.map(sleutel));
  for (const [soort, m] of [['recept', recepten], ['foto', fotos], ['product', producten], ['plan', planning]] as [Soort, Map<number, unknown>][])
    for (const id of m.keys()) if (!nieuw.has(`${soort}/${id}`)) w.push({ soort, id, data: null });
  await verwerk(w);
  return { recepten: d.recepten.length, producten: d.producten.length };
}
