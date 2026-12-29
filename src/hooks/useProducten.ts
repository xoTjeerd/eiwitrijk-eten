import { useState, useEffect, useCallback } from 'react';
import { alleProducten, bewaarProduct, nieuwId, nu, wisProduct } from '../data/opslag';
import { useSync } from '../data/sync';
import { Product } from '../types';

export function useProducten(zoekterm?: string) {
  const [producten, setProducten] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { versie } = useSync();

  const laad = useCallback(async () => {
    const term = (zoekterm ?? '').trim().toLowerCase();
    setProducten(alleProducten().filter(p => !term || p.naam.toLowerCase().includes(term))
      .sort((a, b) => a.categorie.localeCompare(b.categorie, 'nl') || a.naam.localeCompare(b.naam, 'nl')));
    setLoading(false);
  }, [zoekterm]);

  useEffect(() => { laad(); }, [laad, versie]);
  return { producten, loading, herlaad: laad };
}

export async function slaProductOp(product: Partial<Product>): Promise<void> {
  await bewaarProduct({
    ...product,
    id: product.id ?? nieuwId(),
    naam: (product.naam ?? '').trim(),
    categorie: product.categorie || 'Overig',
    eiwit_per_100g: product.eiwit_per_100g || 0,
    vet_per_100g: product.vet_per_100g || 0,
    kcal_per_100g: product.kcal_per_100g || 0,
    choline_mg_per_100g: product.choline_mg_per_100g || undefined,
    zwangerschap_opmerking: product.zwangerschap_opmerking || undefined,
    aangemaakt_op: product.aangemaakt_op ?? nu(),
  });
}

export const verwijderProduct = (id: number): Promise<void> => wisProduct(id);
