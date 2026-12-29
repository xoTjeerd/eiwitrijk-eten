import React, { useState } from 'react';
import { Link, X, Loader } from 'lucide-react';
import { scraapRecept, koppelIngredienten } from '../utils/receptScraper';
import { slaReceptOp } from '../hooks/useRecepten';
import { Product, ReceptIngredient } from '../types';

interface Props {
  producten: Product[];
  onKlaar: (id: number) => void;
  onSluit: () => void;
}

type Stap = 'invoer' | 'laden' | 'fout' | 'bevestigen';

export function UrlImport({ producten, onKlaar, onSluit }: Props) {
  const [url, setUrl] = useState('');
  const [stap, setStap] = useState<Stap>('invoer');
  const [foutmelding, setFoutmelding] = useState('');
  const [preview, setPreview] = useState<{
    titel: string;
    categorie: string;
    porties: number;
    bereidingstijd_min: number;
    ingredienten: ReceptIngredient[];
    bereidingsstappen: string[];
    foto_url?: string;
    bron?: string;
    bron_url: string;
  } | null>(null);
  const [opslaan, setOpslaan] = useState(false);

  const importeer = async () => {
    if (!url.trim()) return;
    setStap('laden');
    setFoutmelding('');
    try {
      const geschraapd = await scraapRecept(url.trim());
      const ingredienten = koppelIngredienten(geschraapd.ingredienten_rauw, producten);
      setPreview({ ...geschraapd, ingredienten });
      setStap('bevestigen');
    } catch (e) {
      setFoutmelding(String(e));
      setStap('fout');
    }
  };

  const voegToe = async () => {
    if (!preview) return;
    setOpslaan(true);
    try {
      const id = await slaReceptOp(
        {
          titel: preview.titel,
          categorie: preview.categorie as any,
          bron: preview.bron,
          bron_url: preview.bron_url,
          porties: preview.porties,
          bereidingstijd_min: preview.bereidingstijd_min,
          bereidingsstappen: preview.bereidingsstappen,
          favoriet: false,
          kindvriendelijk: false,
        },
        preview.ingredienten,
        true
      );
      onKlaar(id);
    } catch (e) {
      alert('Fout bij opslaan: ' + String(e));
    } finally {
      setOpslaan(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
      <div className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6E2DD' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6"
          style={{ borderBottom: '1px solid #E6E2DD' }}>
          <div className="flex items-center gap-3">
            <Link size={16} style={{ color: '#8C8782' }} />
            <span className="text-sm font-semibold uppercase tracking-wide font-montserrat" style={{ color: '#222222' }}>
              Importeer recept
            </span>
          </div>
          <button onClick={onSluit} className="hover:opacity-60">
            <X size={16} style={{ color: '#8C8782' }} />
          </button>
        </div>

        <div className="px-8 py-6">
          {/* URL invoer */}
          {(stap === 'invoer' || stap === 'fout') && (
            <div>
              <p className="text-sm font-montserrat mb-4" style={{ color: '#8C8782' }}>
                Plak een link van een receptensite (bijv. simoneskitchen.nl, allerhande.nl, leukerecepten.nl).
              </p>
              <div className="flex gap-3">
                <input
                  type="url"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && importeer()}
                  placeholder="https://..."
                  autoFocus
                  className="flex-1 px-4 py-3 text-sm font-montserrat bg-transparent outline-none"
                  style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                />
                <button
                  onClick={importeer}
                  disabled={!url.trim()}
                  className="px-5 py-3 text-sm font-semibold font-montserrat uppercase tracking-wide transition-opacity hover:opacity-70 disabled:opacity-40"
                  style={{ backgroundColor: '#222222', color: '#FFFFFF' }}
                >
                  Laden
                </button>
              </div>
              {stap === 'fout' && (
                <p className="mt-3 text-sm font-montserrat" style={{ color: '#E8843A' }}>
                  {foutmelding}
                </p>
              )}
            </div>
          )}

          {/* Laden */}
          {stap === 'laden' && (
            <div className="flex flex-col items-center gap-4 py-12">
              <Loader size={24} className="animate-spin" style={{ color: '#8C8782' }} />
              <p className="text-sm font-montserrat" style={{ color: '#8C8782' }}>Recept ophalen…</p>
            </div>
          )}

          {/* Preview */}
          {stap === 'bevestigen' && preview && (
            <div>
              {/* Foto */}
              {preview.foto_url && (
                <img src={preview.foto_url} alt={preview.titel}
                  className="w-full object-cover mb-6" style={{ maxHeight: 220 }} />
              )}

              {/* Meta */}
              <h2 className="text-xl font-bold uppercase tracking-wide font-montserrat mb-1" style={{ color: '#222222' }}>
                {preview.titel}
              </h2>
              <p className="text-xs font-montserrat mb-5" style={{ color: '#8C8782' }}>
                {preview.categorie} · {preview.porties} {preview.porties === 1 ? 'portie' : 'porties'} · {preview.bereidingstijd_min} min
                {preview.bron && ` · ${preview.bron}`}
              </p>

              {/* Ingrediënten */}
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-wide font-montserrat mb-3" style={{ color: '#8C8782' }}>
                  Ingrediënten ({preview.ingredienten.length})
                </p>
                <ul className="space-y-1.5">
                  {preview.ingredienten.map((ing, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-4">
                      <span className="text-sm font-montserrat" style={{ color: '#222222' }}>{ing.omschrijving}</span>
                      {ing.product ? (
                        <span className="text-xs flex-shrink-0 font-montserrat px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: '#F0F7F0', color: '#4A7C59' }}>
                          {ing.product.naam} · {ing.product.eiwit_per_100g}g/100g
                        </span>
                      ) : (
                        <span className="text-xs flex-shrink-0 font-montserrat" style={{ color: '#E8843A' }}>
                          geen product
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {preview.ingredienten.some(i => !i.product_id) && (
                  <p className="mt-3 text-xs font-montserrat" style={{ color: '#8C8782' }}>
                    Ingrediënten zonder product kun je later in het recept handmatig koppelen.
                  </p>
                )}
              </div>

              {/* Acties */}
              <div className="flex gap-3 pt-4" style={{ borderTop: '1px solid #E6E2DD' }}>
                <button
                  onClick={() => { setStap('invoer'); setPreview(null); }}
                  className="flex-1 py-3 text-sm font-montserrat font-semibold uppercase tracking-wide hover:opacity-70"
                  style={{ border: '1px solid #E6E2DD', color: '#8C8782' }}
                >
                  Terug
                </button>
                <button
                  onClick={voegToe}
                  disabled={opslaan}
                  className="flex-1 py-3 text-sm font-montserrat font-semibold uppercase tracking-wide hover:opacity-70 disabled:opacity-40"
                  style={{ backgroundColor: '#222222', color: '#FFFFFF' }}
                >
                  {opslaan ? 'Opslaan…' : 'Toevoegen aan app'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
