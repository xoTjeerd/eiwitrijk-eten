import React, { useState } from 'react';
import { maakBackup, zetBackupTerug } from '../data/opslag';
import { useInstellingen } from '../hooks/useInstellingen';
import { Fase } from '../types';
import { Account } from '../components/Account';
import { Label } from '../components/Label';

const FASEN: { key: Fase; label: string; factor: number }[] = [
  { key: 'trimester1', label: 'Trimester 1', factor: 1.2 },
  { key: 'trimester23', label: 'Trimester 2 & 3', factor: 1.5 },
  { key: 'borstvoeding', label: 'Borstvoeding', factor: 1.9 },
  { key: 'geen', label: 'Geen zwangerschap', factor: 1.2 },
];

export function Instellingen({ onInfo }: { onInfo: () => void }) {
  const { instellingen, loading, slaOp, berekenEiwitdoel } = useInstellingen();
  const [gewicht, setGewicht] = useState<string>('');
  const [fase, setFase] = useState<Fase>('geen');
  const [doelHandmatig, setDoelHandmatig] = useState(false);
  const [doel, setDoel] = useState<string>('');
  const [opgeslagen, setOpgeslagen] = useState(false);

  React.useEffect(() => {
    if (!loading) {
      setGewicht(String(instellingen.gewicht_kg || ''));
      setFase(instellingen.fase);
      setDoelHandmatig(instellingen.eiwitdoel_handmatig);
      setDoel(String(instellingen.eiwitdoel_g || ''));
    }
  }, [loading, instellingen]);

  const berekendDoel = gewicht && !doelHandmatig
    ? berekenEiwitdoel(Number(gewicht), fase)
    : null;

  const handleOpslaan = async () => {
    await slaOp({
      gewicht_kg: Number(gewicht) || undefined,
      fase,
      eiwitdoel_handmatig: doelHandmatig,
      eiwitdoel_g: doelHandmatig ? Number(doel) : (berekendDoel ?? undefined),
    });
    setOpgeslagen(true);
    setTimeout(() => setOpgeslagen(false), 2000);
  };

  const handleExport = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(maakBackup(), null, 2)], { type: 'application/json' }));
    a.download = `eiwitrijk-backup-${new Date().toLocaleDateString('sv-SE')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const bestand = e.target.files?.[0];
    e.target.value = '';
    if (!bestand || !confirm('Weet je zeker dat je een back-up wilt importeren? Dit vervangt alle huidige gegevens.')) return;
    try {
      const n = await zetBackupTerug(JSON.parse(await bestand.text()));
      alert(`Back-up geïmporteerd: ${n.recepten} recepten en ${n.producten} producten. Laat de app open tot bij Account staat dat alles online staat.`);
    } catch (fout) {
      alert('Importeren is niet gelukt, er is niets veranderd. ' + (fout instanceof SyntaxError ? 'Het bestand is niet leesbaar.' : (fout as Error).message));
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-xl mx-auto px-4 py-6 md:px-10 md:py-10">
        <div className="mb-8" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1.5rem' }}>
          <Label className="block mb-2">INSTELLINGEN</Label>
          <h1 className="text-2xl font-bold uppercase tracking-wide font-montserrat" style={{ color: '#222222' }}>Mijn profiel</h1>
        </div>

        {/* Eiwitdoel */}
        <div className="mb-10 space-y-5">
          <div>
            <Label className="block mb-2">GEWICHT (KG)</Label>
            <input
              type="number"
              value={gewicht}
              onChange={e => setGewicht(e.target.value)}
              placeholder="bijv. 68"
              className="w-40 px-3 py-2 text-base font-montserrat bg-transparent outline-none"
              style={{ border: '1px solid #E6E2DD', color: '#222222' }}
            />
          </div>

          <div>
            <Label className="block mb-3">FASE</Label>
            <div className="space-y-2">
              {FASEN.map(f => (
                <label key={f.key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="fase"
                    value={f.key}
                    checked={fase === f.key}
                    onChange={() => setFase(f.key)}
                  />
                  <span className="text-sm font-montserrat" style={{ color: '#222222' }}>
                    {f.label}
                  </span>
                  {f.key !== 'geen' && (
                    <span className="text-xs font-montserrat" style={{ color: '#8C8782' }}>
                      ({f.factor}g/kg)
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label className="block mb-2">EIWITDOEL (G/DAG)</Label>
            {berekendDoel && !doelHandmatig ? (
              <p className="text-2xl font-bold font-montserrat mb-2" style={{ color: '#222222' }}>
                {berekendDoel}g
                <span className="text-sm font-normal ml-2" style={{ color: '#8C8782' }}>automatisch berekend</span>
              </p>
            ) : null}
            <label className="flex items-center gap-2 text-sm font-montserrat cursor-pointer mb-2">
              <input type="checkbox" checked={doelHandmatig} onChange={e => setDoelHandmatig(e.target.checked)} />
              Handmatig instellen
            </label>
            {doelHandmatig && (
              <input
                type="number"
                value={doel}
                onChange={e => setDoel(e.target.value)}
                placeholder="gram per dag"
                className="w-40 px-3 py-2 text-base font-montserrat bg-transparent outline-none"
                style={{ border: '1px solid #E6E2DD', color: '#222222' }}
              />
            )}
          </div>

          <button
            onClick={handleOpslaan}
            className="text-xs font-semibold uppercase tracking-wide font-montserrat px-6 py-2.5 hover:opacity-70 transition-opacity"
            style={{ color: '#222222', border: '1px solid #222222' }}
          >
            {opgeslagen ? 'Opgeslagen ✓' : 'Opslaan'}
          </button>
        </div>

        <Account />

        {/* Back-up */}
        <div style={{ borderTop: '1px solid #E6E2DD', paddingTop: '2rem' }}>
          <Label className="block mb-5">BACK-UP</Label>
          <div className="flex flex-col items-start md:flex-row gap-3 md:gap-4">
            <button
              onClick={handleExport}
              className="text-xs font-semibold uppercase tracking-wide font-montserrat px-4 py-2 hover:opacity-70"
              style={{ color: '#222222', border: '1px solid #E6E2DD' }}
            >
              Exporteer back-up
            </button>
            <label
              className="text-xs font-montserrat px-4 py-2 hover:opacity-70 cursor-pointer"
              style={{ color: '#8C8782', border: '1px solid #E6E2DD' }}
            >
              Importeer back-up
              <input type="file" accept=".json,application/json" onChange={handleImport} className="sr-only" />
            </label>
          </div>
          <p className="text-xs font-montserrat mt-3" style={{ color: '#8C8782' }}>
            De back-up bevat alle recepten, producten, ingrediënten en dagplanningen als JSON-bestand.
          </p>
          <button onClick={onInfo} className="md:hidden mt-8 text-sm font-montserrat underline" style={{ color: '#222222' }}>Info over eiwit en deze app</button>
        </div>
      </div>
    </div>
  );
}
