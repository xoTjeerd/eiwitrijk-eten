import { useState, useEffect, useCallback } from 'react';
import { alleRecepten, bewaarRecept, fotoVan, nieuwId, nu, volledigRecept, wisRecept } from '../data/opslag';
import { useSync } from '../data/sync';
import { Recept, ReceptIngredient, Voedingswaarden } from '../types';

export function berekenVoedingswaarden(
  ingredienten: ReceptIngredient[],
  porties: number
): Voedingswaarden {
  porties = porties > 0 ? porties : 1;
  let eiwit = 0, vet = 0, kcal = 0, choline = 0;
  for (const ing of ingredienten) {
    if (ing.product && ing.hoeveelheid_gram) {
      const factor = ing.hoeveelheid_gram / 100;
      eiwit += ing.product.eiwit_per_100g * factor;
      vet += ing.product.vet_per_100g * factor;
      kcal += ing.product.kcal_per_100g * factor;
      choline += (ing.product.choline_mg_per_100g || 0) * factor;
    } else if (ing.eiwit_handmatig) {
      eiwit += ing.eiwit_handmatig;
    }
  }
  return {
    eiwit_g: Math.round((eiwit / porties) * 10) / 10,
    vet_g: Math.round((vet / porties) * 10) / 10,
    kcal: Math.round(kcal / porties),
    choline_mg: Math.round((choline / porties) * 10) / 10,
  };
}

export function useRecepten(categorie?: string, zoekterm?: string) {
  const [recepten, setRecepten] = useState<Recept[]>([]);
  const [loading, setLoading] = useState(true);
  const { versie } = useSync();

  const laadRecepten = useCallback(async () => {
    const term = (zoekterm ?? '').trim().toLowerCase();
    setRecepten(alleRecepten()
      .filter(r => categorie === 'favorieten' ? r.favoriet : !categorie || categorie === 'alle-recepten' || r.categorie === categorie)
      .filter(r => !term || r.titel.toLowerCase().includes(term) || r.ingredienten.some(i => i.omschrijving.toLowerCase().includes(term)))
      .sort((a, b) => b.aangemaakt_op.localeCompare(a.aangemaakt_op) || b.id - a.id)
      .map(r => ({ ...r, foto_data: fotoVan(r.id) })));
    setLoading(false);
  }, [categorie, zoekterm]);

  useEffect(() => { laadRecepten(); }, [laadRecepten, versie]);

  return { recepten, loading, herlaad: laadRecepten };
}

export const laadReceptDetail = async (id: number): Promise<Recept | null> => volledigRecept(id);

export async function slaReceptOp(recept: Partial<Recept>, ingredienten: ReceptIngredient[], fotoGewijzigd = false): Promise<number> {
  const oud = recept.id ? volledigRecept(recept.id) : null;
  const id = recept.id ?? nieuwId();
  const { foto_data, ingredienten: _, ...velden } = recept;
  await bewaarRecept({
    ...velden, id,
    titel: (recept.titel ?? '').trim(),
    categorie: recept.categorie ?? 'Ontbijt',
    porties: Math.max(1, recept.porties || 1),
    bereidingstijd_min: recept.bereidingstijd_min || 30,
    bereidingsstappen: recept.bereidingsstappen ?? [],
    kindvriendelijk: Boolean(recept.kindvriendelijk),
    favoriet: Boolean(recept.favoriet),
    aangemaakt_op: oud?.aangemaakt_op ?? nu(),
    ingredienten: ingredienten.map(({ product, ...i }, n) => ({ ...i, product_id: i.product_id || undefined, volgorde: n })),
  }, fotoGewijzigd ? foto_data ?? null : undefined);
  return id;
}

export const verwijderRecept = (id: number): Promise<void> => wisRecept(id);

export async function toggleFavoriet(id: number, huidig: boolean): Promise<void> {
  const r = alleRecepten().find(x => x.id === id);
  if (r) await bewaarRecept({ ...r, favoriet: !huidig });
}
