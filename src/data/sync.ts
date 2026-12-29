// Inloggen en gelijk houden met Supabase (tabel kook_docs, zie server/kookboek.sql).
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '../config';
import { aantalWachtend, bijWijziging, isAnders, isVerstuurd, lokaleGebruiker, maakLeegVoor, neemOver, waarde, wachtend } from './opslag';

// eigen storageKey: Health HQ staat op hetzelfde webadres en gebruikt dezelfde Supabase
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: 'eiwitrijk-eten-login', detectSessionInUrl: false } });

type Toestand = 'ok' | 'bezig' | 'offline' | 'fout';
export const status = { toestand: 'bezig' as Toestand, fout: '', versie: 0, ingelogd: false, eersteKeer: false };
const luisteraars = new Set<() => void>();
const meld = () => luisteraars.forEach(f => f());

export function useSync() {
  const [, teken] = useState(0);
  useEffect(() => { const f = () => teken(n => n + 1); luisteraars.add(f); return () => { luisteraars.delete(f); }; }, []);
  return { ...status, wachtend: aantalWachtend() };
}

const MAX = 800_000; // tekens per verzoek; foto's zijn de grote stukken

async function verstuur() {
  while (aantalWachtend()) {
    const volg = new Map<string, number>(), rijen: { k: string; v: unknown }[] = [];
    let groot = 0;
    for (const [k, n] of wachtend()) {
      const v = waarde(k), l = JSON.stringify(v).length;
      if (rijen.length && (groot + l > MAX || rijen.length >= 100)) break;
      rijen.push({ k, v }); volg.set(k, n); groot += l;
    }
    const { data, error } = await sb.from('kook_docs').upsert(rijen, { onConflict: 'user_id,k' }).select('k,updated_at');
    if (error) throw error;
    if (!data?.length) throw new Error('De server heeft niets opgeslagen.');
    await isVerstuurd(data, volg);
    meld();
  }
}

async function haalOp() {
  const lijst: { k: string; updated_at: string }[] = [];
  for (let van = 0; ; van += 1000) {
    const { data, error } = await sb.from('kook_docs').select('k,updated_at').order('k').range(van, van + 999);
    if (error) throw error;
    lijst.push(...data);
    if (data.length < 1000) break;
  }
  // foto's als laatste, dan staan de recepten er het snelst
  const nodig = lijst.filter(r => isAnders(r.k, r.updated_at)).map(r => r.k).sort((a, b) => +a.startsWith('foto/') - +b.startsWith('foto/'));
  for (let i = 0; i < nodig.length;) {
    const n = nodig[i].startsWith('foto/') ? 8 : 60;
    const { data, error } = await sb.from('kook_docs').select('k,v,updated_at').in('k', nodig.slice(i, i + n));
    if (error) throw error;
    await neemOver(data);
    i += n; status.versie++; meld();
  }
}

let loopt: Promise<void> | null = null, nogEens = false;
export function sync(): Promise<void> {
  if (loopt) { nogEens = true; return loopt; }
  if (!status.ingelogd) return Promise.resolve();
  return loopt = (async () => {
    status.toestand = 'bezig'; meld();
    try {
      do { nogEens = false; await verstuur(); await haalOp(); } while (nogEens);
      status.toestand = 'ok'; status.fout = '';
    } catch (e) {
      status.toestand = navigator.onLine ? 'fout' : 'offline'; status.fout = (e as Error).message ?? String(e);
      console.warn('Synchroniseren mislukt:', status.fout);
    } finally { loopt = null; status.eersteKeer = false; meld(); }
  })();
}

async function aan(id: string) {
  if (lokaleGebruiker() !== id) { await maakLeegVoor(id); status.versie++; status.eersteKeer = true; }
  status.ingelogd = true; meld();
  void sync();
}

let klok: ReturnType<typeof setTimeout>;
export async function startSync() {
  bijWijziging(() => { meld(); clearTimeout(klok); klok = setTimeout(sync, 600); });
  const { data } = await sb.auth.getSession();
  if (data.session) await aan(data.session.user.id);
  // zonder internet kan de login niet ververst worden; wie al ingelogd was houdt zijn recepten
  else if (!navigator.onLine && lokaleGebruiker()) { status.ingelogd = true; status.toestand = 'offline'; }
  sb.auth.onAuthStateChange((soort, sessie) => {
    if (soort === 'SIGNED_OUT' && navigator.onLine) { status.ingelogd = false; meld(); }
    if (soort === 'TOKEN_REFRESHED' && sessie) void sync();
  });
  addEventListener('online', async () => {
    const { data: d } = await sb.auth.getSession();
    if (d.session) void sync(); else { status.ingelogd = false; meld(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void sync(); });
}

export async function logIn(email: string, wachtwoord: string): Promise<string | null> {
  const { data, error } = await sb.auth.signInWithPassword({ email, password: wachtwoord });
  if (error) return /invalid login/i.test(error.message) ? 'E-mailadres of wachtwoord klopt niet.' : navigator.onLine ? 'Inloggen is niet gelukt: ' + error.message : 'Je hebt geen internet.';
  await aan(data.user.id);
  return null;
}

export async function logUit() {
  await sync();
  if (aantalWachtend() && !confirm('Er zijn wijzigingen die nog niet online staan. Als je nu uitlogt, raak je die kwijt. Toch uitloggen?')) return;
  await sb.auth.signOut({ scope: 'local' });
  await maakLeegVoor();
  history.replaceState(null, ''); // na opnieuw inloggen begin je bij de recepten
  status.ingelogd = false; status.versie++; meld();
}

export async function wijzigWachtwoord(nieuw: string): Promise<string | null> {
  const { error } = await sb.auth.updateUser({ password: nieuw });
  return error ? 'Wijzigen is niet gelukt: ' + error.message : null;
}
