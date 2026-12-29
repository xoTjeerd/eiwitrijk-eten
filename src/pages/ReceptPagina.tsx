import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Edit2, Trash2, Clock, Egg, Utensils, Baby, Minus, Plus, ExternalLink } from 'lucide-react';
import { laadReceptDetail, berekenVoedingswaarden, verwijderRecept, toggleFavoriet } from '../hooks/useRecepten';
import { Recept, Voedingswaarden, ReceptIngredient } from '../types';
import { FotoVlak } from '../components/FotoVlak';
import { useSync } from '../data/sync';
import { Label } from '../components/Label';
import { schaalIngredient as schaalTekst } from '../utils/schaalIngredient';

interface Props {
  receptId: number;
  onTerug: () => void;
  onBewerk: (id: number) => void;
}

export function ReceptPagina({ receptId, onTerug, onBewerk }: Props) {
  const [recept, setRecept] = useState<Recept | null>(null);
  const [voedingswaarden, setVoedingswaarden] = useState<Voedingswaarden | null>(null);
  const [portiesAantal, setPortiesAantal] = useState(1);
  const [loading, setLoading] = useState(true);

  const { versie } = useSync();
  const eerste = useRef(true);

  useEffect(() => {
    laadReceptDetail(receptId).then(r => {
      if (r) {
        setRecept(r);
        if (eerste.current) setPortiesAantal(r.porties);
        eerste.current = false;
        if (r.ingredienten) {
          setVoedingswaarden(berekenVoedingswaarden(r.ingredienten, r.porties));
        }
      }
    }).finally(() => setLoading(false));
  }, [receptId, versie]);

  const schaalFactor = recept ? portiesAantal / recept.porties : 1;

  const schaalIngredient = (ing: ReceptIngredient): string =>
    schaalTekst(ing.omschrijving, schaalFactor, recept?.porties ?? 1, portiesAantal);

  const geschaaldeVoedingswaarden = recept && voedingswaarden ? {
    eiwit_g: Math.round(voedingswaarden.eiwit_g * portiesAantal * 10) / 10,
    vet_g: Math.round(voedingswaarden.vet_g * portiesAantal * 10) / 10,
    kcal: Math.round(voedingswaarden.kcal * portiesAantal),
    choline_mg: Math.round(voedingswaarden.choline_mg * portiesAantal * 10) / 10,
  } : null;

  const handleVerwijder = async () => {
    if (!recept) return;
    if (confirm(`Wil je "${recept.titel}" verwijderen?`)) {
      await verwijderRecept(recept.id);
      onTerug();
    }
  };

  const handleFavoriet = async () => {
    if (!recept) return;
    try {
      await toggleFavoriet(recept.id, recept.favoriet);
      setRecept({ ...recept, favoriet: !recept.favoriet });
    } catch (e) {
      console.error('Fout bij favoriet togglen:', e);
      alert('Kon favoriet niet opslaan: ' + e);
    }
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-sm font-montserrat" style={{ color: '#8C8782' }}>Laden…</p>
    </div>
  );

  if (!recept) return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-sm font-montserrat" style={{ color: '#8C8782' }}>Recept niet gevonden.</p>
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-6 md:px-10 md:py-10">
        {/* Navigatie */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onTerug}
            className="flex items-center gap-2 text-xs font-montserrat hover:opacity-70 transition-opacity"
            style={{ color: '#8C8782' }}
          >
            <ArrowLeft size={14} />
            Terug
          </button>
          <div className="flex items-center gap-3">
            <button onClick={handleFavoriet} aria-label="Favoriet" aria-pressed={recept.favoriet} className="p-2 -m-2 hover:opacity-70 transition-opacity">
              <Heart
                size={18}
                style={{ color: recept.favoriet ? '#222222' : '#8C8782' }}
                fill={recept.favoriet ? '#222222' : 'none'}
              />
            </button>
            <button
              onClick={() => onBewerk(recept.id)}
              className="flex items-center gap-1.5 text-xs font-montserrat hover:opacity-70 transition-opacity"
              style={{ color: '#8C8782' }}
            >
              <Edit2 size={14} />
              Bewerken
            </button>
            <button
              onClick={handleVerwijder}
              className="flex items-center gap-1.5 text-xs font-montserrat hover:opacity-70 transition-opacity"
              style={{ color: '#8C8782' }}
            >
              <Trash2 size={14} />
              Verwijderen
            </button>
          </div>
        </div>

        {/* Inhoud: foto links, info rechts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 mb-10">
          {/* Foto */}
          <div>
            <FotoVlak fotoData={recept.foto_data} className="w-full aspect-[4/3] md:aspect-square" alt={recept.titel} />
          </div>

          {/* Info */}
          <div className="pt-2">
            <Label className="block mb-3">{recept.categorie}</Label>
            <h1 className="text-2xl font-bold uppercase tracking-wide font-montserrat leading-tight mb-6 hyphens-auto break-words" style={{ color: '#222222' }}>
              {recept.titel}
            </h1>

            {/* Bron */}
            {recept.bron && (
              <p className="text-xs font-montserrat mb-6 italic" style={{ color: '#8C8782' }}>
                {recept.bron_url ? (
                  <a href={recept.bron_url} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-1">
                    {recept.bron} <ExternalLink size={10} />
                  </a>
                ) : recept.bron}
              </p>
            )}

            {/* Iconen-rij */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="flex items-start gap-2">
                <Egg size={16} style={{ color: '#8C8782', marginTop: 2 }} />
                <div>
                  <Label className="block">EIWIT</Label>
                  <p className="text-xl font-bold font-montserrat" style={{ color: '#222222' }}>
                    {geschaaldeVoedingswaarden?.eiwit_g ?? '—'}g
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock size={16} style={{ color: '#8C8782', marginTop: 2 }} />
                <div>
                  <Label className="block">TIJD</Label>
                  <p className="text-xl font-bold font-montserrat" style={{ color: '#222222' }}>
                    {recept.bereidingstijd_min} min
                    {recept.tijd_toelichting && <span className="text-sm font-normal"> {recept.tijd_toelichting}</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Utensils size={16} style={{ color: '#8C8782', marginTop: 2 }} />
                <div>
                  <Label className="block">PORTIES</Label>
                  <div className="flex items-center gap-4 md:gap-3 mt-1">
                    <button
                      aria-label="Minder porties" onClick={() => setPortiesAantal(n => Math.max(1, n - 1))}
                      className="p-3 -m-3 hover:opacity-70 transition-opacity"
                    >
                      <Minus size={14} style={{ color: '#8C8782' }} />
                    </button>
                    <span className="text-xl font-bold font-montserrat" style={{ color: '#222222' }}>
                      {portiesAantal}
                    </span>
                    <button
                      aria-label="Meer porties" onClick={() => setPortiesAantal(n => n + 1)}
                      className="p-3 -m-3 hover:opacity-70 transition-opacity"
                    >
                      <Plus size={14} style={{ color: '#8C8782' }} />
                    </button>
                  </div>
                </div>
              </div>
              {recept.kindvriendelijk && (
                <div className="flex items-start gap-2">
                  <Baby size={16} style={{ color: '#8C8782', marginTop: 2 }} />
                  <div>
                    <Label className="block">VOOR DE KLEINE</Label>
                    <p className="text-sm font-montserrat mt-1" style={{ color: '#222222' }}>
                      {recept.kindvriendelijk_toelichting || 'Kindvriendelijk'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Voedingswaarden samenvatting */}
            {geschaaldeVoedingswaarden && (
              <div className="flex flex-wrap gap-3 mt-1">
                {[
                  { label: 'eiwit', waarde: geschaaldeVoedingswaarden.eiwit_g, eenheid: 'g' },
                  { label: 'vet', waarde: geschaaldeVoedingswaarden.vet_g, eenheid: 'g' },
                  { label: 'kcal', waarde: geschaaldeVoedingswaarden.kcal, eenheid: '' },
                  { label: 'choline', waarde: geschaaldeVoedingswaarden.choline_mg, eenheid: 'mg' },
                ].map(({ label, waarde, eenheid }) => waarde > 0 ? (
                  <span key={label} className="text-xs font-montserrat px-2 py-1 rounded-full"
                    style={{ backgroundColor: '#F5F2EF', color: '#8C8782' }}>
                    ± {waarde}{eenheid} {label}
                  </span>
                ) : null)}
                <span className="text-xs font-montserrat self-center" style={{ color: '#8C8782' }}>
                  {portiesAantal === 1 ? 'per portie' : `voor ${portiesAantal} porties`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Ingrediënten en bereiding */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
          {/* Ingrediënten */}
          <div>
            <div className="mb-5" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1rem' }}>
              <Label>INGREDIËNTEN (EIWIT)</Label>
            </div>
            <ul className="space-y-2">
              {recept.ingredienten?.map((ing, i) => {
                const factor = ing.product && ing.hoeveelheid_gram
                  ? ing.hoeveelheid_gram / 100 * schaalFactor
                  : null;
                const eiwitIng = factor != null
                  ? Math.round(ing.product!.eiwit_per_100g * factor * 10) / 10
                  : ing.eiwit_handmatig
                  ? Math.round(ing.eiwit_handmatig * schaalFactor * 10) / 10
                  : null;
                const vetIng = factor != null
                  ? Math.round(ing.product!.vet_per_100g * factor * 10) / 10
                  : null;
                const kcalIng = factor != null
                  ? Math.round(ing.product!.kcal_per_100g * factor)
                  : null;

                return (
                  <li key={i} className="flex justify-between items-baseline gap-2">
                    <span className="text-sm font-montserrat" style={{ color: '#222222' }}>
                      {schaalIngredient(ing)}
                      {ing.eenheid && ing.eenheid !== 'g' && ing.eenheid !== 'ml' && (
                        <span className="ml-1 text-xs" style={{ color: '#8C8782' }}>{ing.eenheid}</span>
                      )}
                      {ing.product?.zwangerschap_opmerking && (
                        <span className="ml-1 text-[10px]" style={{ color: '#8C8782' }}>
                          ⚠ {ing.product.zwangerschap_opmerking}
                        </span>
                      )}
                    </span>
                    <span className="text-xs flex-shrink-0 flex gap-2" style={{ color: '#8C8782' }}>
                      {eiwitIng !== null && eiwitIng > 0 && <span>{eiwitIng}g eiwit</span>}
                      {vetIng !== null && vetIng > 0 && <span>{vetIng}g vet</span>}
                      {kcalIng !== null && kcalIng > 0 && <span>{kcalIng} kcal</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Bereiding */}
          <div>
            <div className="mb-5" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1rem' }}>
              <Label>BEREIDING</Label>
            </div>
            <ol className="space-y-4">
              {recept.bereidingsstappen.map((stap, i) => (
                <li key={i} className="flex gap-3">
                  <span className="text-xs font-semibold font-montserrat flex-shrink-0 mt-0.5" style={{ color: '#8C8782' }}>
                    {i + 1}.
                  </span>
                  <p className="text-sm font-montserrat leading-relaxed" style={{ color: '#222222' }}>
                    {stap}
                  </p>
                </li>
              ))}
            </ol>

            {/* Tip */}
            {recept.tip && (
              <div className="mt-8 pt-6" style={{ borderTop: '1px solid #E6E2DD' }}>
                <Label className="block mb-2">TIP</Label>
                <p className="text-sm font-playfair italic leading-relaxed" style={{ color: '#8C8782' }}>
                  {recept.tip}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
