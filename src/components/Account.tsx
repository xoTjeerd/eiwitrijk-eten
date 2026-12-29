import React, { useState } from 'react';
import { logUit, sync, useSync, wijzigWachtwoord } from '../data/sync';
import { Label } from './Label';

const knop = 'text-xs font-montserrat px-4 py-2 hover:opacity-70';

export function Account() {
  const s = useSync();
  const [open, setOpen] = useState(false);
  const [nieuw, setNieuw] = useState('');
  const [melding, setMelding] = useState('');
  const n = s.wachtend, rest = n ? ` Nog ${n} ${n === 1 ? 'wijziging' : 'wijzigingen'} te bewaren.` : '';
  const tekst = s.toestand === 'ok' && !n ? 'Alles staat online.'
    : s.toestand === 'offline' ? 'Geen internet.' + rest
    : s.toestand === 'fout' ? 'Online bewaren lukt nu niet.' + rest : 'Bezig met bijwerken…' + rest;

  const bewaar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nieuw.length < 12) return setMelding('Kies minstens 12 tekens.');
    const fout = await wijzigWachtwoord(nieuw);
    setMelding(fout ?? 'Je wachtwoord is gewijzigd.');
    if (!fout) { setNieuw(''); setOpen(false); }
  };

  return (
    <div className="mb-10" style={{ borderTop: '1px solid #E6E2DD', paddingTop: '2rem' }}>
      <Label className="block mb-3">ACCOUNT</Label>
      <p role="status" className="text-sm font-montserrat mb-4" style={{ color: '#222222' }}>{tekst}</p>
      <div className="flex flex-wrap gap-3">
        {(s.toestand === 'fout' || s.toestand === 'offline') && <button onClick={() => sync()} className={knop} style={{ color: '#222222', border: '1px solid #222222' }}>Opnieuw proberen</button>}
        <button onClick={() => { setOpen(!open); setMelding(''); }} className={knop} style={{ color: '#222222', border: '1px solid #E6E2DD' }}>Wachtwoord wijzigen</button>
        <button onClick={() => logUit()} className={knop} style={{ color: '#8C8782', border: '1px solid #E6E2DD' }}>Uitloggen</button>
      </div>
      {open && (
        <form onSubmit={bewaar} className="flex gap-3 mt-4">
          <input type="password" autoComplete="new-password" aria-label="Nieuw wachtwoord" placeholder="Nieuw wachtwoord" value={nieuw} onChange={e => setNieuw(e.target.value)}
            className="flex-1 min-w-0 px-3 py-2 text-sm font-montserrat bg-transparent outline-none" style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
          <button className={knop} style={{ color: '#222222', border: '1px solid #222222' }}>Bewaar</button>
        </form>
      )}
      {melding && <p role="alert" className="text-sm font-montserrat mt-3" style={{ color: '#222222' }}>{melding}</p>}
    </div>
  );
}
