import React, { useState } from 'react';
import { Plus, Edit2, Trash2, X, Check } from 'lucide-react';
import { useProducten, slaProductOp, verwijderProduct } from '../hooks/useProducten';
import { Product, ProductCategorie } from '../types';
import { Label } from '../components/Label';

const CATEGORIEEN: ProductCategorie[] = ['Vis', 'Vlees', 'Zuivel en ei', 'Plantaardig', 'Groenten', 'Granen', 'Overig'];

export function ProductenDatabase() {
  const [zoekterm, setZoekterm] = useState('');
  const { producten, loading, herlaad } = useProducten(zoekterm);
  const [bewerkenId, setBewerkenId] = useState<number | null>(null);
  const [nieuw, setNieuw] = useState(false);
  const [formulier, setFormulier] = useState<Partial<Product>>({});

  const startBewerken = (p: Product) => {
    setBewerkenId(p.id);
    setFormulier({ ...p });
  };

  const startNieuw = () => {
    setNieuw(true);
    setFormulier({ categorie: 'Overig', eiwit_per_100g: 0, vet_per_100g: 0, kcal_per_100g: 0 });
  };

  const annuleer = () => {
    setBewerkenId(null);
    setNieuw(false);
    setFormulier({});
  };

  const slaOp = async () => {
    if (!formulier.naam?.trim()) return;
    await slaProductOp(formulier);
    annuleer();
    herlaad();
  };

  const verwijder = async (id: number, naam: string) => {
    if (confirm(`Wil je "${naam}" verwijderen?`)) {
      await verwijderProduct(id);
      herlaad();
    }
  };

  const groepen: Record<string, Product[]> = {};
  for (const p of producten) {
    if (!groepen[p.categorie]) groepen[p.categorie] = [];
    groepen[p.categorie].push(p);
  }

  const kolomHeaders = ['Naam', 'Eiwit (g)', 'Vet (g)', 'Kcal', 'Choline (mg)', 'Zwangerschap'];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-6 md:px-10 md:py-10">
        <div className="flex items-end justify-between mb-8" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1.5rem' }}>
          <div>
            <Label className="block mb-2">DATABASE</Label>
            <h1 className="text-2xl font-bold uppercase tracking-wide font-montserrat" style={{ color: '#222222' }}>Producten</h1>
            <p className="text-xs font-montserrat mt-1" style={{ color: '#8C8782' }}>Voedingswaarden per 100 gram</p>
          </div>
          <button onClick={startNieuw}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide font-montserrat px-4 py-2 hover:opacity-70 transition-opacity"
            style={{ color: '#222222' }}>
            <Plus size={14} /> Nieuw product
          </button>
        </div>

        <div className="mb-6">
          <input
            type="text"
            placeholder="Zoek product…"
            value={zoekterm}
            onChange={e => setZoekterm(e.target.value)}
            className="w-full md:w-64 px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
            style={{ border: '1px solid #E6E2DD', color: '#222222' }}
          />
        </div>

        {/* Nieuw-formulier */}
        {nieuw && (
          <div className="mb-8 p-5" style={{ backgroundColor: '#F2EFEB' }}>
            <Label className="block mb-4">NIEUW PRODUCT</Label>
            <ProductFormulier formulier={formulier} onChange={setFormulier} onSla={slaOp} onAnnuleer={annuleer} />
          </div>
        )}

        {loading ? (
          <p className="text-sm font-montserrat" style={{ color: '#8C8782' }}>Laden…</p>
        ) : (
          CATEGORIEEN.filter(c => groepen[c]?.length).map(cat => (
            <div key={cat} className="mb-10">
              <p className="text-[10px] tracking-widest uppercase font-montserrat mb-4" style={{ color: '#8C8782' }}>{cat}</p>
              <table className="w-full text-sm font-montserrat">
                <thead>
                  <tr style={{ borderBottom: '1px solid #E6E2DD' }}>
                    {kolomHeaders.map(h => (
                      <th key={h} className={`${h.startsWith('Choline') || h === 'Zwangerschap' ? 'hidden md:table-cell ' : ''}text-left pb-2 text-[10px] tracking-widest uppercase`} style={{ color: '#8C8782', fontWeight: 600 }}>
                        {h}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(groepen[cat] || []).map(p => (
                    bewerkenId === p.id ? (
                      <tr key={p.id}>
                        <td colSpan={7} className="py-3">
                          <ProductFormulier formulier={formulier} onChange={setFormulier} onSla={slaOp} onAnnuleer={annuleer} />
                        </td>
                      </tr>
                    ) : (
                      <tr key={p.id} style={{ borderBottom: '1px solid #E6E2DD' }}>
                        <td className="py-3 pr-4" style={{ color: '#222222' }}>{p.naam}
                          {p.zwangerschap_opmerking && <span className="md:hidden block text-xs" style={{ color: '#8C8782' }}>{p.zwangerschap_opmerking}</span>}
                        </td>
                        <td className="py-3 pr-4" style={{ color: '#222222' }}>{p.eiwit_per_100g}</td>
                        <td className="py-3 pr-4" style={{ color: '#222222' }}>{p.vet_per_100g}</td>
                        <td className="py-3 pr-4" style={{ color: '#222222' }}>{p.kcal_per_100g}</td>
                        <td className="hidden md:table-cell py-3 pr-4" style={{ color: '#8C8782' }}>{p.choline_mg_per_100g ?? '—'}</td>
                        <td className="hidden md:table-cell py-3 pr-4" style={{ color: '#8C8782' }}>{p.zwangerschap_opmerking ?? '—'}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <button aria-label={`${p.naam} bewerken`} onClick={() => startBewerken(p)} className="p-2 -m-1 hover:opacity-70">
                              <Edit2 size={12} style={{ color: '#8C8782' }} />
                            </button>
                            <button aria-label={`${p.naam} verwijderen`} onClick={() => verwijder(p.id, p.naam)} className="p-2 -m-1 hover:opacity-70">
                              <Trash2 size={12} style={{ color: '#8C8782' }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  ))}
                </tbody>
              </table>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ProductFormulier({ formulier, onChange, onSla, onAnnuleer }: {
  formulier: Partial<Product>;
  onChange: (f: Partial<Product>) => void;
  onSla: () => void;
  onAnnuleer: () => void;
}) {
  const veld = (key: keyof Product, label: string, type = 'text') => (
    <div>
      <Label className="block mb-1">{label}</Label>
      <input
        type={type}
        value={(formulier[key] as string | number) ?? ''}
        onChange={e => onChange({ ...formulier, [key]: type === 'number' ? Number(e.target.value) : e.target.value })}
        className="w-full px-2 py-1.5 text-sm font-montserrat bg-white outline-none"
        style={{ border: '1px solid #E6E2DD', color: '#222222' }}
      />
    </div>
  );

  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
      <div className="col-span-2">
        <Label className="block mb-1">NAAM</Label>
        <input
          type="text"
          value={formulier.naam ?? ''}
          onChange={e => onChange({ ...formulier, naam: e.target.value })}
          className="w-full px-2 py-1.5 text-sm font-montserrat bg-white outline-none"
          style={{ border: '1px solid #E6E2DD', color: '#222222' }}
        />
      </div>
      <div>
        <Label className="block mb-1">CATEGORIE</Label>
        <select
          value={formulier.categorie ?? 'Overig'}
          onChange={e => onChange({ ...formulier, categorie: e.target.value as ProductCategorie })}
          className="w-full px-2 py-1.5 text-sm font-montserrat bg-white outline-none"
          style={{ border: '1px solid #E6E2DD', color: '#222222' }}
        >
          {CATEGORIEEN.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <Label className="block mb-1">EIWIT</Label>
        <input type="number" value={formulier.eiwit_per_100g ?? 0} step="0.1"
          onChange={e => onChange({ ...formulier, eiwit_per_100g: Number(e.target.value) })}
          className="w-full px-2 py-1.5 text-sm font-montserrat bg-white outline-none"
          style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
      </div>
      <div>
        <Label className="block mb-1">VET</Label>
        <input type="number" value={formulier.vet_per_100g ?? 0} step="0.1"
          onChange={e => onChange({ ...formulier, vet_per_100g: Number(e.target.value) })}
          className="w-full px-2 py-1.5 text-sm font-montserrat bg-white outline-none"
          style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
      </div>
      <div>
        <Label className="block mb-1">KCAL</Label>
        <input type="number" value={formulier.kcal_per_100g ?? 0}
          onChange={e => onChange({ ...formulier, kcal_per_100g: Number(e.target.value) })}
          className="w-full px-2 py-1.5 text-sm font-montserrat bg-white outline-none"
          style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
      </div>
      {veld('choline_mg_per_100g', 'CHOLINE (MG)', 'number')}
      <div className="col-span-2">
        <Label className="block mb-1">ZWANGERSCHAP OPMERKING</Label>
        <input type="text" value={formulier.zwangerschap_opmerking ?? ''}
          onChange={e => onChange({ ...formulier, zwangerschap_opmerking: e.target.value })}
          placeholder="bijv. max. 1x per week"
          className="w-full px-2 py-1.5 text-sm font-montserrat bg-white outline-none"
          style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
      </div>
      <div className="col-span-2 md:col-span-3 flex items-end gap-3">
        <button type="button" onClick={onSla}
          className="flex items-center gap-1.5 text-xs font-semibold font-montserrat px-4 py-2 hover:opacity-70"
          style={{ color: '#222222', border: '1px solid #222222' }}>
          <Check size={12} /> Opslaan
        </button>
        <button type="button" onClick={onAnnuleer}
          className="text-xs font-montserrat hover:opacity-70"
          style={{ color: '#8C8782' }}>
          Annuleren
        </button>
      </div>
    </div>
  );
}
