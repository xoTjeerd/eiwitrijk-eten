import { useState, useEffect } from 'react';
import { bewaarInstellingen, leesInstellingen } from '../data/opslag';
import { useSync } from '../data/sync';
import { Instellingen, Fase } from '../types';

function berekenDoel(gewicht: number, fase: Fase): number {
  const factor = fase === 'trimester1' ? 1.2 : fase === 'trimester23' ? 1.5 : fase === 'borstvoeding' ? 1.9 : 1.2;
  return Math.round(gewicht * factor);
}

export function useInstellingen() {
  const [instellingen, setInstellingen] = useState<Instellingen>({
    fase: 'geen',
    eiwitdoel_handmatig: false,
  });
  const [loading, setLoading] = useState(true);
  const { versie } = useSync();

  useEffect(() => { setInstellingen(leesInstellingen()); setLoading(false); }, [versie]);

  const slaOp = async (nieuweInst: Partial<Instellingen>) => {
    const bijgewerkt = { ...instellingen, ...nieuweInst };
    if (!bijgewerkt.eiwitdoel_handmatig && bijgewerkt.gewicht_kg && bijgewerkt.fase !== 'geen') {
      bijgewerkt.eiwitdoel_g = berekenDoel(bijgewerkt.gewicht_kg, bijgewerkt.fase);
    }
    await bewaarInstellingen(bijgewerkt);
    setInstellingen(bijgewerkt);
  };

  const berekenEiwitdoel = (gewicht: number, fase: Fase) => berekenDoel(gewicht, fase);

  return { instellingen, loading, slaOp, berekenEiwitdoel };
}
