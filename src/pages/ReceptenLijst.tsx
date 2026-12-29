import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Plus, Search, Filter, X, Link } from 'lucide-react';
import { useRecepten, berekenVoedingswaarden } from '../hooks/useRecepten';
import { laadReceptDetail } from '../hooks/useRecepten';
import { ReceptKaart } from '../components/ReceptKaart';
import { useSync } from '../data/sync';
import { Label } from '../components/Label';
import { UrlImport } from '../components/UrlImport';
import { LINK_IMPORT } from '../utils/receptScraper';
import { useProducten } from '../hooks/useProducten';
import { Recept, Voedingswaarden, Categorie } from '../types';

interface Props {
  categorie: string;
  onReceptKlik: (id: number) => void;
  onNieuwRecept: () => void;
  onCategorie: (categorie: string) => void;
}

const CATEGORIEEN = ['Ontbijt', 'Lunch', 'Avondeten', 'Weekend prep', 'Tussendoor'];
// onthoudt waar je was als je vanuit een recept teruggaat
const scrollStand: Record<string, number> = {};

export function ReceptenLijst({ categorie, onReceptKlik, onNieuwRecept, onCategorie }: Props) {
  const [urlImportOpen, setUrlImportOpen] = useState(false);
  const [zoekterm, setZoekterm] = useState('');
  const { producten } = useProducten();
  const [filterOpen, setFilterOpen] = useState(false);
  const [minEiwit, setMinEiwit] = useState('');
  const [maxTijd, setMaxTijd] = useState('');
  const [alleenKindvriendelijk, setAlleenKindvriendelijk] = useState(false);
  const [sorteer, setSorteer] = useState<'default' | 'eiwit' | 'tijd'>('default');
  const [voedingswaarden, setVoedingswaarden] = useState<Record<number, Voedingswaarden>>({});

  const { recepten, loading } = useRecepten(categorie, zoekterm);

  const { eersteKeer } = useSync();
  const lijst = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (!loading && lijst.current) lijst.current.scrollTop = scrollStand[categorie] ?? 0; }, [loading]);

  useEffect(() => {
    const laadVoedingswaarden = async () => {
      const resultaat: Record<number, Voedingswaarden> = {};
      for (const recept of recepten) {
        const detail = await laadReceptDetail(recept.id);
        if (detail?.ingredienten) {
          resultaat[recept.id] = berekenVoedingswaarden(detail.ingredienten, detail.porties);
        }
      }
      setVoedingswaarden(resultaat);
    };
    if (recepten.length) laadVoedingswaarden();
  }, [recepten]);

  let gefilterd = recepten.filter(r => {
    if (alleenKindvriendelijk && !r.kindvriendelijk) return false;
    if (minEiwit && voedingswaarden[r.id]) {
      if (voedingswaarden[r.id].eiwit_g < parseFloat(minEiwit)) return false;
    }
    if (maxTijd && r.bereidingstijd_min > parseInt(maxTijd)) return false;
    return true;
  });

  if (sorteer === 'eiwit') {
    gefilterd.sort((a, b) => (voedingswaarden[b.id]?.eiwit_g || 0) - (voedingswaarden[a.id]?.eiwit_g || 0));
  } else if (sorteer === 'tijd') {
    gefilterd.sort((a, b) => a.bereidingstijd_min - b.bereidingstijd_min);
  }

  const titel = categorie === 'alle-recepten' ? 'Alle recepten'
    : categorie === 'favorieten' ? 'Favorieten'
    : categorie;

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden" ref={lijst} onScroll={e => { scrollStand[categorie] = e.currentTarget.scrollTop; }}>
      {urlImportOpen && (
        <UrlImport
          producten={producten}
          onKlaar={id => { setUrlImportOpen(false); onReceptKlik(id); }}
          onSluit={() => setUrlImportOpen(false)}
        />
      )}
      <div className="max-w-5xl mx-auto px-4 py-6 md:px-10 md:py-10">
        {/* Header */}
        <div className="flex items-end justify-between mb-8" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1.5rem' }}>
          <div>
            <Label className="block mb-2">RECEPTEN</Label>
            <h1 className="text-2xl font-bold uppercase tracking-wide font-montserrat" style={{ color: '#222222' }}>
              {titel}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {LINK_IMPORT && <button
              onClick={() => setUrlImportOpen(true)}
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide font-montserrat px-4 py-2 transition-opacity hover:opacity-70"
              style={{ color: '#8C8782' }}
              title="Importeer recept via URL"
            >
              <Link size={14} />
              Van link
            </button>}
            <button
              onClick={onNieuwRecept}
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide font-montserrat pl-4 py-2 md:px-4 transition-opacity hover:opacity-70"
              style={{ color: '#222222' }}
            >
              <Plus size={14} />
              <span>Nieuw<span className="hidden md:inline"> recept</span></span>
            </button>
          </div>
        </div>

        {/* Categorieën op de telefoon; op een groot scherm staan ze in de zijbalk */}
        {categorie !== 'favorieten' && (
          <div className="md:hidden flex gap-2 overflow-x-auto -mx-4 px-4 mb-5 geen-balk">
            {['alle-recepten', ...CATEGORIEEN].map(c => (
              <button key={c} onClick={() => onCategorie(c)} aria-pressed={c === categorie}
                className="flex-shrink-0 px-4 py-2 rounded-full text-xs font-montserrat"
                style={c === categorie ? { backgroundColor: '#222222', color: '#FFFFFF' } : { backgroundColor: '#F2EFEB', color: '#222222' }}>
                {c === 'alle-recepten' ? 'Alles' : c}
              </button>
            ))}
          </div>
        )}

        {/* Zoek en filter */}
        <div className="flex items-center gap-3 mb-8">
          <div className="flex-1 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#8C8782' }} />
            <input
              type="text"
              placeholder="Zoek op naam of ingrediënt…"
              value={zoekterm}
              onChange={e => setZoekterm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm font-montserrat bg-transparent outline-none"
              style={{ border: '1px solid #E6E2DD', color: '#222222' }}
            />
            {zoekterm && (
              <button onClick={() => setZoekterm('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X size={14} style={{ color: '#8C8782' }} />
              </button>
            )}
          </div>
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className="flex items-center gap-2 text-xs font-montserrat px-3 py-2 transition-opacity hover:opacity-70"
            style={{ color: filterOpen ? '#222222' : '#8C8782', border: '1px solid #E6E2DD' }}
          >
            <Filter size={14} />
            Filter
          </button>
        </div>

        {/* Filteropties */}
        {filterOpen && (
          <div className="mb-8 p-5 flex flex-wrap gap-6" style={{ backgroundColor: '#F2EFEB' }}>
            <div>
              <Label className="block mb-2">MIN. EIWIT (g/portie)</Label>
              <input
                type="number"
                value={minEiwit}
                onChange={e => setMinEiwit(e.target.value)}
                placeholder="bijv. 20"
                className="w-24 px-3 py-1.5 text-sm font-montserrat bg-white outline-none"
                style={{ border: '1px solid #E6E2DD' }}
              />
            </div>
            <div>
              <Label className="block mb-2">MAX. TIJD (min)</Label>
              <input
                type="number"
                value={maxTijd}
                onChange={e => setMaxTijd(e.target.value)}
                placeholder="bijv. 30"
                className="w-24 px-3 py-1.5 text-sm font-montserrat bg-white outline-none"
                style={{ border: '1px solid #E6E2DD' }}
              />
            </div>
            <div>
              <Label className="block mb-2">KINDVRIENDELIJK</Label>
              <label className="flex items-center gap-2 text-sm font-montserrat cursor-pointer">
                <input
                  type="checkbox"
                  checked={alleenKindvriendelijk}
                  onChange={e => setAlleenKindvriendelijk(e.target.checked)}
                />
                Alleen kindvriendelijk
              </label>
            </div>
            <div>
              <Label className="block mb-2">SORTEREN</Label>
              <select
                value={sorteer}
                onChange={e => setSorteer(e.target.value as any)}
                className="px-3 py-1.5 text-sm font-montserrat bg-white outline-none"
                style={{ border: '1px solid #E6E2DD' }}
              >
                <option value="default">Standaard</option>
                <option value="eiwit">Meest eiwit</option>
                <option value="tijd">Snelst</option>
              </select>
            </div>
          </div>
        )}

        {/* Receptenraster */}
        {loading || (eersteKeer && !recepten.length) ? (
          <p className="text-sm font-montserrat" style={{ color: '#8C8782' }}>Laden…</p>
        ) : gefilterd.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-sm font-montserrat mb-4" style={{ color: '#8C8782' }}>Geen recepten gevonden.</p>
            <button
              onClick={onNieuwRecept}
              className="text-xs font-semibold uppercase tracking-wide font-montserrat px-4 py-2 hover:opacity-70 transition-opacity"
              style={{ color: '#222222', border: '1px solid #E6E2DD' }}
            >
              Voeg je eerste recept toe
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-8 md:gap-y-10 sm:grid-cols-3">
            {gefilterd.map(recept => (
              <ReceptKaart
                key={recept.id}
                recept={recept}
                voedingswaarden={voedingswaarden[recept.id]}
                onClick={() => onReceptKlik(recept.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
