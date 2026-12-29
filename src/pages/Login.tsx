import React, { useState } from 'react';
import { logIn } from '../data/sync';
import { Label } from '../components/Label';

export function Login() {
  const [email, setEmail] = useState('');
  const [wachtwoord, setWachtwoord] = useState('');
  const [fout, setFout] = useState('');
  const [bezig, setBezig] = useState(false);

  const verstuur = async (e: React.FormEvent) => {
    e.preventDefault();
    setBezig(true); setFout('');
    try { setFout(await logIn(email.trim(), wachtwoord) ?? ''); }
    catch (x) { setFout('Inloggen is niet gelukt: ' + (x as Error).message); }
    finally { setBezig(false); }
  };
  const veld = 'w-full px-3 py-3 text-base font-montserrat bg-transparent outline-none';
  const rand = { border: '1px solid #E6E2DD', color: '#222222' };

  return (
    <main className="min-h-dvh flex items-center justify-center px-6">
      <form onSubmit={verstuur} className="w-full max-w-xs space-y-5">
        <h1 className="text-2xl font-bold uppercase tracking-widest font-montserrat mb-10" style={{ color: '#222222' }}>Eiwitrijk<br />Eten</h1>
        <label className="block"><Label className="block mb-1.5">E-MAILADRES</Label>
          <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} className={veld} style={rand} /></label>
        <label className="block"><Label className="block mb-1.5">WACHTWOORD</Label>
          <input type="password" autoComplete="current-password" required value={wachtwoord} onChange={e => setWachtwoord(e.target.value)} className={veld} style={rand} /></label>
        {fout && <p role="alert" className="text-sm font-montserrat" style={{ color: '#B4541A' }}>{fout}</p>}
        <button disabled={bezig} className="w-full py-3 text-xs font-semibold uppercase tracking-wide font-montserrat disabled:opacity-50" style={{ backgroundColor: '#222222', color: '#FFFFFF' }}>
          {bezig ? 'Bezig…' : 'Log in'}
        </button>
      </form>
    </main>
  );
}
