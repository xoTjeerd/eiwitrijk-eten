import React from 'react';
import { Clock, Egg } from 'lucide-react';
import { Recept, Voedingswaarden } from '../types';
import { FotoVlak } from './FotoVlak';

interface ReceptKaartProps {
  recept: Recept;
  voedingswaarden?: Voedingswaarden;
  onClick: () => void;
}

export function ReceptKaart({ recept, voedingswaarden, onClick }: ReceptKaartProps) {
  return (
    <button
      onClick={onClick}
      className="text-left w-full self-start group"
    >
      <FotoVlak
        fotoData={recept.foto_data}
        className="w-full aspect-[4/3] mb-3"
        alt={recept.titel}
      />
      <div>
        <p className="text-[10px] tracking-widest uppercase font-montserrat mb-1" style={{ color: '#8C8782' }}>
          {recept.categorie}
        </p>
        <h3 className="text-sm font-semibold uppercase tracking-wide font-montserrat leading-snug mb-2 hyphens-auto break-words group-hover:opacity-70 transition-opacity" style={{ color: '#222222' }}>
          {recept.titel}
        </h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {voedingswaarden && (
            <span className="flex items-center gap-1 text-xs" style={{ color: '#8C8782' }}>
              <Egg size={12} className="flex-shrink-0" />
              {voedingswaarden.eiwit_g}g eiwit
            </span>
          )}
          <span className="flex items-center gap-1 text-xs" style={{ color: '#8C8782' }}>
            <Clock size={12} className="flex-shrink-0" />
            {recept.bereidingstijd_min} min
            {recept.tijd_toelichting && <span className="hidden md:inline">{recept.tijd_toelichting}</span>}
          </span>
        </div>
      </div>
    </button>
  );
}
