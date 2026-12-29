import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Plus, Trash2, GripVertical, Search } from 'lucide-react';
import { laadReceptDetail, slaReceptOp, berekenVoedingswaarden } from '../hooks/useRecepten';
import { useProducten } from '../hooks/useProducten';
import { Recept, ReceptIngredient, Categorie, Product } from '../types';
import { Label } from '../components/Label';
import { FotoVlak } from '../components/FotoVlak';

interface Props {
  receptId?: number;
  onOpgeslagen: (id: number) => void;
  onAnnuleer: () => void;
}

function verkleinFoto(dataUrl: string, maxZijde = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const schaal = Math.min(1, maxZijde / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * schaal);
      canvas.height = Math.round(img.height * schaal);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => reject(new Error('Dit fotoformaat kan niet worden gelezen'));
    img.src = dataUrl;
  });
}

const leegIngredient = (): ReceptIngredient => ({
  omschrijving: '',
  volgorde: 0,
});

export function ReceptFormulier({ receptId, onOpgeslagen, onAnnuleer }: Props) {
  const [loading, setLoading] = useState(true);
  const [titel, setTitel] = useState('');
  const [categorie, setCategorie] = useState<Categorie>('Ontbijt');
  const [bron, setBron] = useState('');
  const [bronUrl, setBronUrl] = useState('');
  const [porties, setPorties] = useState(2);
  const [bereidingstijd, setBereidingstijd] = useState(30);
  const [tijdToelichting, setTijdToelichting] = useState('');
  const [kindvriendelijk, setKindvriendelijk] = useState(false);
  const [kindvriendelijkToelichting, setKindvriendelijkToelichting] = useState('');
  const [stappen, setStappen] = useState<string[]>(['']);
  const [tip, setTip] = useState('');
  const [fotoData, setFotoData] = useState('');
  const [fotoGewijzigd, setFotoGewijzigd] = useState(false);
  const [favoriet, setFavoriet] = useState(false);
  const [ingredienten, setIngredienten] = useState<ReceptIngredient[]>([leegIngredient()]);
  const [productZoek, setProductZoek] = useState<Record<number, string>>({});
  const [productSuggesties, setProductSuggesties] = useState<Record<number, Product[]>>({});
  const { producten } = useProducten();
  const [berekend, setBerekend] = useState({ eiwit: 0, vet: 0, kcal: 0 });
  const [opslaan, setOpslaan] = useState(false);

  useEffect(() => {
    if (receptId) {
      laadReceptDetail(receptId).then(r => {
        if (r) {
          setTitel(r.titel);
          setCategorie(r.categorie);
          setBron(r.bron || '');
          setBronUrl(r.bron_url || '');
          setPorties(r.porties);
          setBereidingstijd(r.bereidingstijd_min);
          setTijdToelichting(r.tijd_toelichting || '');
          setKindvriendelijk(r.kindvriendelijk);
          setKindvriendelijkToelichting(r.kindvriendelijk_toelichting || '');
          setStappen(r.bereidingsstappen.length ? r.bereidingsstappen : ['']);
          setTip(r.tip || '');
          setFotoData(r.foto_data || '');
          setFavoriet(r.favoriet);
          if (r.ingredienten?.length) setIngredienten(r.ingredienten);
        }
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [receptId]);

  useEffect(() => {
    const w = berekenVoedingswaarden(ingredienten, porties);
    setBerekend({ eiwit: w.eiwit_g, vet: w.vet_g, kcal: w.kcal });
  }, [ingredienten, porties]);

  const zoekProducten = (index: number, term: string) => {
    setProductZoek(prev => ({ ...prev, [index]: term }));
    if (term.length < 1) {
      setProductSuggesties(prev => ({ ...prev, [index]: [] }));
      setIngredienten(prev => prev.map((ing, i) =>
        i === index ? { ...ing, product_id: undefined, product: undefined } : ing));
      return;
    }
    const gevonden = producten.filter(p => p.naam.toLowerCase().includes(term.toLowerCase())).slice(0, 6);
    setProductSuggesties(prev => ({ ...prev, [index]: gevonden }));
  };

  const kiesProduct = (index: number, product: Product) => {
    const bijgewerkt = [...ingredienten];
    bijgewerkt[index] = {
      ...bijgewerkt[index],
      product_id: product.id,
      product: product,
    };
    setIngredienten(bijgewerkt);
    setProductZoek(prev => ({ ...prev, [index]: product.naam }));
    setProductSuggesties(prev => ({ ...prev, [index]: [] }));
  };

  const updateIngredient = (index: number, veld: keyof ReceptIngredient, waarde: unknown) => {
    const bijgewerkt = [...ingredienten];
    bijgewerkt[index] = { ...bijgewerkt[index], [veld]: waarde };
    setIngredienten(bijgewerkt);
  };

  const voegIngredientToe = () => {
    setIngredienten([...ingredienten, { ...leegIngredient(), volgorde: ingredienten.length }]);
  };

  const verwijderIngredient = (index: number) => {
    setIngredienten(ingredienten.filter((_, i) => i !== index));
    // zoekvelden zijn per index opgeslagen; na verwijderen zouden ze bij de verkeerde rij staan
    setProductZoek({});
    setProductSuggesties({});
  };

  const kiesFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const bestand = e.target.files?.[0];
    e.target.value = '';
    if (!bestand) return;
    const adres = URL.createObjectURL(bestand);
    try {
      setFotoData(await verkleinFoto(adres));
      setFotoGewijzigd(true);
    } catch (fout) {
      alert('Kon foto niet laden: ' + (fout as Error).message);
    } finally {
      URL.revokeObjectURL(adres);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titel.trim()) return;
    setOpslaan(true);
    try {
      const id = await slaReceptOp(
        { id: receptId, titel, categorie, bron, bron_url: bronUrl, porties, bereidingstijd_min: bereidingstijd,
          tijd_toelichting: tijdToelichting, kindvriendelijk, kindvriendelijk_toelichting: kindvriendelijkToelichting,
          bereidingsstappen: stappen.filter(s => s.trim()), tip, foto_data: fotoData || undefined, favoriet },
        ingredienten.filter(i => i.omschrijving.trim()),
        fotoGewijzigd || !receptId
      );
      onOpgeslagen(id);
    } catch (e) {
      console.error(e);
      alert('Fout bij opslaan: ' + String(e));
    } finally {
      setOpslaan(false);
    }
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-sm font-montserrat" style={{ color: '#8C8782' }}>Laden…</p>
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <form onSubmit={handleSubmit}>
        <div className="max-w-4xl mx-auto px-4 py-6 md:px-10 md:py-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-8" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1.5rem' }}>
            <button type="button" onClick={onAnnuleer} className="flex items-center gap-2 text-xs font-montserrat hover:opacity-70" style={{ color: '#8C8782' }}>
              <ArrowLeft size={14} /> Annuleren
            </button>
            <div className="flex items-center gap-4">
              {berekend.eiwit > 0 && (
                <span className="text-xs font-montserrat" style={{ color: '#8C8782' }}>
                  {berekend.eiwit}g eiwit · {berekend.kcal} kcal per portie
                </span>
              )}
              <button
                type="submit"
                disabled={opslaan}
                className="text-xs font-semibold uppercase tracking-wide font-montserrat px-4 py-2 hover:opacity-70 transition-opacity disabled:opacity-50"
                style={{ color: '#222222', border: '1px solid #222222' }}
              >
                {opslaan ? 'Opslaan…' : 'Opslaan'}
              </button>
            </div>
          </div>

          {/* Basisgegevens */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 mb-10">
            {/* Foto */}
            <div>
              <label
                className="block w-full aspect-[4/3] md:aspect-square cursor-pointer hover:opacity-80 transition-opacity relative"
              >
                <FotoVlak fotoData={fotoData} className="w-full h-full" />
                <div className="absolute inset-0 flex items-end justify-center pb-4">
                  <span className="text-[10px] tracking-widest uppercase font-montserrat px-3 py-1.5" style={{ color: '#8C8782', backgroundColor: 'rgba(255,255,255,0.8)' }}>
                    Kies foto
                  </span>
                </div>
                <input type="file" accept="image/*" onChange={kiesFoto} className="sr-only" />
              </label>
            </div>

            {/* Velden */}
            <div className="space-y-5">
              <div>
                <Label className="block mb-1.5">TITEL</Label>
                <input
                  type="text"
                  value={titel}
                  onChange={e => setTitel(e.target.value)}
                  placeholder="Naam van het recept"
                  required
                  className="w-full px-3 py-2 text-base font-montserrat bg-transparent outline-none"
                  style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                />
              </div>
              <div>
                <Label className="block mb-1.5">CATEGORIE</Label>
                <select
                  value={categorie}
                  onChange={e => setCategorie(e.target.value as Categorie)}
                  className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                  style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                >
                  {['Ontbijt','Lunch','Avondeten','Weekend prep','Tussendoor'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="block mb-1.5">PORTIES</Label>
                  <input type="number" value={porties} onChange={e => setPorties(Number(e.target.value))} min={1}
                    className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                    style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
                </div>
                <div>
                  <Label className="block mb-1.5">TIJD (min)</Label>
                  <input type="number" value={bereidingstijd} onChange={e => setBereidingstijd(Number(e.target.value))} min={1}
                    className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                    style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
                </div>
              </div>
              <div>
                <Label className="block mb-1.5">TIJDTOELICHTING (optioneel)</Label>
                <input type="text" value={tijdToelichting} onChange={e => setTijdToelichting(e.target.value)}
                  placeholder="bijv. + een nacht"
                  className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                  style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
              </div>
              <div>
                <Label className="block mb-1.5">BRON</Label>
                <input type="text" value={bron} onChange={e => setBron(e.target.value)}
                  placeholder="bijv. naar Emily English"
                  className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                  style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="kindvriendelijk" checked={kindvriendelijk}
                  onChange={e => setKindvriendelijk(e.target.checked)} />
                <label htmlFor="kindvriendelijk" className="text-sm font-montserrat" style={{ color: '#222222' }}>
                  Kindvriendelijk
                </label>
              </div>
              {kindvriendelijk && (
                <input type="text" value={kindvriendelijkToelichting}
                  onChange={e => setKindvriendelijkToelichting(e.target.value)}
                  placeholder="Toelichting voor kinderen"
                  className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                  style={{ border: '1px solid #E6E2DD', color: '#222222' }} />
              )}
            </div>
          </div>

          {/* Ingrediënten */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-5" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1rem' }}>
              <Label>INGREDIËNTEN</Label>
              <button type="button" onClick={voegIngredientToe}
                className="flex items-center gap-1 text-xs font-montserrat hover:opacity-70" style={{ color: '#8C8782' }}>
                <Plus size={12} /> Toevoegen
              </button>
            </div>
            <div className="hidden md:grid grid-cols-[4fr_3fr_2fr_2fr_2fr_1fr] gap-2 mb-2 px-0">
              <div className="text-xs font-montserrat uppercase" style={{ color: '#8C8782' }}>Omschrijving</div>
              <div className="text-xs font-montserrat uppercase" style={{ color: '#8C8782' }}>Product</div>
              <div className="text-xs font-montserrat uppercase" style={{ color: '#8C8782' }}>Gram</div>
              <div className="text-xs font-montserrat uppercase" style={{ color: '#8C8782' }}>Eenheid</div>
              <div className="text-xs font-montserrat uppercase" style={{ color: '#8C8782' }}>Eiwit (g)</div>
            </div>
            <div className="space-y-3">
              {ingredienten.map((ing, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2.5rem] md:grid-cols-[4fr_3fr_2fr_2fr_2fr_1fr] gap-2 items-start pb-4 md:pb-0 border-b md:border-0 border-[#E6E2DD]">
                  {/* Omschrijving */}
                  <div className="col-span-4 md:col-span-1">
                    <input
                      type="text"
                      value={ing.omschrijving}
                      onChange={e => updateIngredient(i, 'omschrijving', e.target.value)}
                      placeholder="bijv. 2 eieren"
                      className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                      style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                    />
                  </div>
                  {/* Product zoeken */}
                  <div className="relative col-span-4 md:col-span-1">
                    {/* oranje rand als gram ingevuld maar geen product gekoppeld */}
                    <input
                      type="text"
                      value={productZoek[i] ?? (ing.product ? ing.product.naam : '')}
                      onChange={e => zoekProducten(i, e.target.value)}
                      placeholder="Koppel product…"
                      className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                      style={{
                        border: ing.hoeveelheid_gram && !ing.product_id
                          ? '1px solid #E8843A'
                          : '1px solid #E6E2DD',
                        color: '#222222',
                      }}
                    />
                    {productSuggesties[i]?.length > 0 && (
                      <div className="absolute z-10 top-full left-0 right-0 shadow-sm" style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6E2DD' }}>
                        {productSuggesties[i].map(p => (
                          <button key={p.id} type="button"
                            className="w-full text-left px-3 py-2 text-sm font-montserrat hover:opacity-70"
                            style={{ color: '#222222', borderBottom: '1px solid #E6E2DD' }}
                            onClick={() => kiesProduct(i, p)}>
                            {p.naam}
                            <span className="text-xs ml-2" style={{ color: '#8C8782' }}>{p.eiwit_per_100g}g/100g</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {ing.hoeveelheid_gram && !ing.product_id && (
                      <p className="text-[10px] mt-0.5 font-montserrat" style={{ color: '#E8843A' }}>
                        Koppel product voor macro's
                      </p>
                    )}
                  </div>
                  {/* Gram */}
                  <div>
                    <input
                      type="number"
                      value={ing.hoeveelheid_gram || ''}
                      onChange={e => updateIngredient(i, 'hoeveelheid_gram', e.target.value ? Number(e.target.value) : undefined)}
                      placeholder="gram"
                      className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                      style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                    />
                  </div>
                  {/* Eenheid */}
                  <div>
                    <input
                      type="text"
                      value={ing.eenheid || ''}
                      onChange={e => updateIngredient(i, 'eenheid', e.target.value || undefined)}
                      placeholder="eenheid"
                      className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none"
                      style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                    />
                  </div>
                  {/* Handmatig eiwit; wordt genegeerd zodra product + gram zijn ingevuld */}
                  <div>
                    <input
                      type="number"
                      step="0.1"
                      value={ing.eiwit_handmatig ?? ''}
                      onChange={e => updateIngredient(i, 'eiwit_handmatig', e.target.value ? Number(e.target.value) : undefined)}
                      placeholder={ing.product && ing.hoeveelheid_gram ? 'auto' : 'eiwit'}
                      disabled={Boolean(ing.product && ing.hoeveelheid_gram)}
                      className="w-full px-3 py-2 text-sm font-montserrat bg-transparent outline-none disabled:opacity-40"
                      style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                    />
                  </div>
                  {/* Verwijder */}
                  <div className="flex justify-center pt-2.5">
                    <button type="button" aria-label="Ingrediënt verwijderen" onClick={() => verwijderIngredient(i)} className="p-2 -m-2 hover:opacity-70">
                      <Trash2 size={14} style={{ color: '#8C8782' }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bereidingsstappen */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-5" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1rem' }}>
              <Label>BEREIDING</Label>
              <button type="button"
                onClick={() => setStappen([...stappen, ''])}
                className="flex items-center gap-1 text-xs font-montserrat hover:opacity-70" style={{ color: '#8C8782' }}>
                <Plus size={12} /> Stap toevoegen
              </button>
            </div>
            <div className="space-y-3">
              {stappen.map((stap, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <span className="text-xs font-semibold font-montserrat pt-2.5 flex-shrink-0" style={{ color: '#8C8782' }}>{i + 1}.</span>
                  <textarea
                    value={stap}
                    onChange={e => {
                      const nieuw = [...stappen];
                      nieuw[i] = e.target.value;
                      setStappen(nieuw);
                    }}
                    rows={2}
                    className="flex-1 px-3 py-2 text-sm font-montserrat bg-transparent outline-none resize-none"
                    style={{ border: '1px solid #E6E2DD', color: '#222222' }}
                    placeholder={`Stap ${i + 1}…`}
                  />
                  {stappen.length > 1 && (
                    <button type="button"
                      onClick={() => setStappen(stappen.filter((_, j) => j !== i))}
                      className="pt-2.5 hover:opacity-70">
                      <Trash2 size={14} style={{ color: '#8C8782' }} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Tip */}
          <div className="mb-10">
            <Label className="block mb-3">TIP (OPTIONEEL)</Label>
            <textarea
              value={tip}
              onChange={e => setTip(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-sm font-playfair italic bg-transparent outline-none resize-none"
              style={{ border: '1px solid #E6E2DD', color: '#8C8782' }}
              placeholder="Een handige tip voor dit recept…"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
