import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { alleRecepten, bewaarPlan, nieuwId, planningOp, wisPlan } from '../data/opslag';
import { laadReceptDetail, berekenVoedingswaarden } from '../hooks/useRecepten';
import { useInstellingen } from '../hooks/useInstellingen';
import { DagplanItem, Maaltijd, Recept, Voedingswaarden } from '../types';
import { useSync } from '../data/sync';
import { Label } from '../components/Label';

const MAALTIJDEN: { key: Maaltijd; label: string }[] = [
  { key: 'ontbijt', label: 'Ontbijt' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'tussendoor', label: 'Tussendoor' },
  { key: 'avondeten', label: 'Avondeten' },
];

function datumString(d: Date) {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function formatDatum(d: Date) {
  return d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function Dagplanner() {
  const [datum, setDatum] = useState(new Date());
  const [items, setItems] = useState<(DagplanItem & { voedingswaarden?: Voedingswaarden })[]>([]);
  const [totaal, setTotaal] = useState({ eiwit: 0, vet: 0, kcal: 0, choline: 0 });
  const [receptenZoek, setReceptenZoek] = useState<Record<Maaltijd, string>>({} as any);
  const [zoekResultaten, setZoekResultaten] = useState<Record<Maaltijd, Recept[]>>({} as any);
  const { versie } = useSync();
  const { instellingen, berekenEiwitdoel } = useInstellingen();

  const laadDag = async () => {
    const rows = planningOp(datumString(datum));

    const verrijkt = await Promise.all(rows.map(async (item) => {
      const detail = await laadReceptDetail(item.recept_id);
      let vw: Voedingswaarden | undefined;
      if (detail?.ingredienten) {
        const basis = berekenVoedingswaarden(detail.ingredienten, detail.porties);
        vw = {
          eiwit_g: Math.round(basis.eiwit_g * item.aantal_porties * 10) / 10,
          vet_g: Math.round(basis.vet_g * item.aantal_porties * 10) / 10,
          kcal: Math.round(basis.kcal * item.aantal_porties),
          choline_mg: Math.round(basis.choline_mg * item.aantal_porties * 10) / 10,
        };
      }
      return { ...item, titel: detail?.titel, voedingswaarden: vw };
    }));

    setItems(verrijkt);
    const t = verrijkt.reduce((acc, i) => ({
      eiwit: acc.eiwit + (i.voedingswaarden?.eiwit_g || 0),
      vet: acc.vet + (i.voedingswaarden?.vet_g || 0),
      kcal: acc.kcal + (i.voedingswaarden?.kcal || 0),
      choline: acc.choline + (i.voedingswaarden?.choline_mg || 0),
    }), { eiwit: 0, vet: 0, kcal: 0, choline: 0 });
    setTotaal({ ...t, eiwit: Math.round(t.eiwit * 10) / 10 });
  };

  useEffect(() => { laadDag(); }, [datum, versie]);

  const zoekRecepten = async (maaltijd: Maaltijd, term: string) => {
    setReceptenZoek(prev => ({ ...prev, [maaltijd]: term }));
    if (!term) { setZoekResultaten(prev => ({ ...prev, [maaltijd]: [] })); return; }
    const rows = alleRecepten().filter(r => r.titel.toLowerCase().includes(term.trim().toLowerCase())).slice(0, 6);
    setZoekResultaten(prev => ({ ...prev, [maaltijd]: rows }));
  };

  const voegToe = async (maaltijd: Maaltijd, receptId: number) => {
    await bewaarPlan({ id: nieuwId(), datum: datumString(datum), maaltijd, recept_id: receptId, aantal_porties: 1 });
    setReceptenZoek(prev => ({ ...prev, [maaltijd]: '' }));
    setZoekResultaten(prev => ({ ...prev, [maaltijd]: [] }));
    laadDag();
  };

  const verwijder = async (id: number) => {
    await wisPlan(id);
    laadDag();
  };

  const doel = instellingen.eiwitdoel_g
    || (instellingen.gewicht_kg ? berekenEiwitdoel(instellingen.gewicht_kg, instellingen.fase) : 0);
  const voortgang = doel > 0 ? Math.min(100, (totaal.eiwit / doel) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6 md:px-10 md:py-10">
        {/* Header */}
        <div className="flex items-end justify-between mb-8" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1.5rem' }}>
          <div>
            <Label className="block mb-2">DAGPLANNER</Label>
            <div className="flex items-center gap-3">
              <button onClick={() => setDatum(d => { const n = new Date(d); n.setDate(n.getDate()-1); return n; })} className="hover:opacity-70">
                <ChevronLeft size={18} style={{ color: '#8C8782' }} />
              </button>
              <h1 className="text-xl font-bold uppercase tracking-wide font-montserrat" style={{ color: '#222222' }}>
                {formatDatum(datum)}
              </h1>
              <button onClick={() => setDatum(d => { const n = new Date(d); n.setDate(n.getDate()+1); return n; })} className="hover:opacity-70">
                <ChevronRight size={18} style={{ color: '#8C8782' }} />
              </button>
            </div>
          </div>
          <button onClick={() => setDatum(new Date())}
            className="text-xs font-montserrat hover:opacity-70" style={{ color: '#8C8782' }}>
            Vandaag
          </button>
        </div>

        {/* Voortgangsbalk */}
        {doel > 0 && (
          <div className="mb-8 p-5" style={{ backgroundColor: '#F2EFEB' }}>
            <div className="flex justify-between items-baseline mb-2">
              <Label>EIWIT VANDAAG</Label>
              <span className="text-sm font-montserrat font-semibold" style={{ color: '#222222' }}>
                {totaal.eiwit}g / {doel}g
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: '#E6E2DD' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${voortgang}%`, backgroundColor: '#222222' }}
              />
            </div>
            <div className="flex gap-6 mt-3 text-xs font-montserrat" style={{ color: '#8C8782' }}>
              <span>{totaal.kcal} kcal</span>
              <span>{Math.round(totaal.vet * 10) / 10}g vet</span>
              {instellingen.fase !== 'geen' && (
                <span>Choline: {Math.round(totaal.choline * 10) / 10}mg / 450mg</span>
              )}
            </div>
          </div>
        )}

        {/* Maaltijden */}
        <div className="space-y-8">
          {MAALTIJDEN.map(({ key, label }) => {
            const maaltijdItems = items.filter(i => i.maaltijd === key);
            return (
              <div key={key}>
                <p className="text-[10px] tracking-widest uppercase font-montserrat mb-4" style={{ color: '#8C8782' }}>{label}</p>

                {maaltijdItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between py-2" style={{ borderBottom: '1px solid #E6E2DD' }}>
                    <div>
                      <p className="text-sm font-montserrat font-semibold" style={{ color: '#222222' }}>
                        {(item as any).titel}
                      </p>
                      {item.voedingswaarden && (
                        <p className="text-xs font-montserrat" style={{ color: '#8C8782' }}>
                          {item.voedingswaarden.eiwit_g}g eiwit · {item.voedingswaarden.kcal} kcal
                        </p>
                      )}
                    </div>
                    <button onClick={() => verwijder(item.id)} className="hover:opacity-70">
                      <Trash2 size={14} style={{ color: '#8C8782' }} />
                    </button>
                  </div>
                ))}

                {/* Recept toevoegen */}
                <div className="relative mt-2">
                  <input
                    type="text"
                    value={receptenZoek[key] || ''}
                    onChange={e => zoekRecepten(key, e.target.value)}
                    placeholder="+ Recept toevoegen…"
                    className="w-full py-2 text-sm font-montserrat bg-transparent outline-none"
                    style={{ borderBottom: '1px solid #E6E2DD', color: '#8C8782' }}
                  />
                  {zoekResultaten[key]?.length > 0 && (
                    <div className="absolute z-10 top-full left-0 right-0 shadow-sm" style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6E2DD' }}>
                      {zoekResultaten[key].map(r => (
                        <button key={r.id} type="button"
                          className="w-full text-left px-3 py-2 text-sm font-montserrat hover:opacity-70"
                          style={{ color: '#222222', borderBottom: '1px solid #E6E2DD' }}
                          onClick={() => voegToe(key, r.id)}>
                          {r.titel}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
