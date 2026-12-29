import { Categorie, ReceptIngredient } from '../types';

// Een browser mag andere websites niet zelf uitlezen. Dit gaat aan zodra er een serverfunctie voor is.
export const LINK_IMPORT = false;

export interface GescraaptRecept {
  titel: string;
  categorie: Categorie;
  porties: number;
  bereidingstijd_min: number;
  bereidingsstappen: string[];
  ingredienten_rauw: string[];
  tip?: string;
  foto_url?: string;
  bron?: string;
  bron_url: string;
}

// ISO 8601 duration → minuten (PT30M, PT1H30M, etc.)
function parseDuur(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/i);
  if (!match) return 30;
  return (parseInt(match[1] || '0') * 60) + parseInt(match[2] || '0');
}

function parsePorties(waarde: unknown): number {
  if (typeof waarde === 'number') return Math.max(1, waarde);
  if (typeof waarde === 'string') {
    const n = parseInt(waarde);
    return isNaN(n) ? 4 : Math.max(1, n);
  }
  if (waarde && typeof waarde === 'object' && 'value' in waarde) {
    return parsePorties((waarde as any).value);
  }
  return 4;
}

function parseInstructies(instructies: unknown): string[] {
  if (!instructies) return [];
  if (typeof instructies === 'string') return [instructies];
  if (Array.isArray(instructies)) {
    return instructies.flatMap((item: any) => {
      if (typeof item === 'string') return [item];
      if (item['@type'] === 'HowToSection') return parseInstructies(item.itemListElement);
      if (item['@type'] === 'HowToStep') return [item.text || item.name || ''];
      if (item.text) return [item.text];
      return [];
    }).filter(Boolean);
  }
  return [];
}

function extractJsonLd(html: string): any | null {
  const regex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    try {
      const data = JSON.parse(match[1]);
      const candidates = Array.isArray(data) ? data : data['@graph'] ? data['@graph'] : [data];
      for (const item of candidates) {
        if (item['@type'] === 'Recipe' || item['@type']?.includes?.('Recipe')) return item;
      }
    } catch { /* ongeldige JSON, doorgaan */ }
  }
  return null;
}

function detectCategorie(titel: string, trefwoorden: string): Categorie {
  const tekst = (titel + ' ' + trefwoorden).toLowerCase();
  if (/ontbijt|oats|pap|shake|bowl.*ontbijt/.test(tekst)) return 'Ontbijt';
  if (/lunch|wrap|sandwich|toastie|salade/.test(tekst)) return 'Lunch';
  if (/tussendoor|snack|shake|smoothie|bar/.test(tekst)) return 'Tussendoor';
  if (/prep|batch|week/.test(tekst)) return 'Weekend prep';
  return 'Avondeten';
}

async function haalPagina(_url: string): Promise<string> {
  throw new Error('Importeren van een link werkt nog niet in deze versie.');
}

export async function scraapRecept(url: string): Promise<GescraaptRecept> {
  const html: string = await haalPagina(url);

  const schema = extractJsonLd(html);
  if (!schema) throw new Error('Geen receptdata gevonden op deze pagina. Probeer een recept-URL van een bekende receptensite.');

  const titel = schema.name || 'Onbekend recept';
  const trefwoorden = Array.isArray(schema.keywords)
    ? schema.keywords.join(' ')
    : (schema.keywords || schema.recipeCategory || '');

  const porties = parsePorties(schema.recipeYield);
  const bereidingstijd_min = parseDuur(schema.totalTime || schema.cookTime || schema.prepTime || 'PT30M');
  const bereidingsstappen = parseInstructies(schema.recipeInstructions);

  const ingredienten_rauw: string[] = Array.isArray(schema.recipeIngredient)
    ? schema.recipeIngredient.filter(Boolean)
    : [];

  // Haal de grootste afbeelding op
  let foto_url: string | undefined;
  const img = schema.image;
  if (typeof img === 'string') foto_url = img;
  else if (Array.isArray(img)) foto_url = img[0]?.url || img[0];
  else if (img?.url) foto_url = img.url;

  const bron = schema.author?.name || new URL(url).hostname.replace('www.', '');

  return {
    titel,
    categorie: detectCategorie(titel, trefwoorden),
    porties,
    bereidingstijd_min,
    bereidingsstappen,
    ingredienten_rauw,
    foto_url,
    bron,
    bron_url: url,
  };
}

// Zet een ingredient-string om naar een ReceptIngredient,
// met koppeling aan het meest passende product uit de DB.
export function koppelIngredienten(
  rauwe: string[],
  producten: { id: number; naam: string; eiwit_per_100g: number; vet_per_100g: number; kcal_per_100g: number; choline_mg_per_100g?: number }[]
): ReceptIngredient[] {
  return rauwe.map((omschrijving, i) => {
    const lower = omschrijving.toLowerCase();

    // Hoeveelheid in gram herkennen (bijv. "200 g kipfilet", "250gr", "150 gram")
    const gramMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:gr?\.?|gram)\b/);
    const hoeveelheid_gram = gramMatch ? parseFloat(gramMatch[1].replace(',', '.')) : undefined;

    // Eenheid herkennen
    let eenheid: string | undefined;
    if (/\bml\b/.test(lower)) eenheid = 'ml';
    else if (/\b(?:el|eetlepel)\b/.test(lower)) eenheid = 'el';
    else if (/\b(?:tl|theelepel)\b/.test(lower)) eenheid = 'tl';
    else if (/\b(?:stuk|stuks|stuken)\b/.test(lower)) eenheid = 'stuks';
    else if (/\b(?:plak|plakje|plakjes)\b/.test(lower)) eenheid = 'plakjes';
    else if (/\b(?:snee|sneetje|sneetjes)\b/.test(lower)) eenheid = 'snee';
    else if (/\b(?:handje|handful)\b/.test(lower)) eenheid = 'handje';
    else if (/\bscoop\b/.test(lower)) eenheid = 'scoop';
    else if (hoeveelheid_gram) eenheid = 'g';

    // Product zoeken op basis van sleutelwoorden
    let best: typeof producten[0] | undefined;
    let bestScore = 0;
    for (const p of producten) {
      const pNaam = p.naam.toLowerCase();
      // Splits productnaam in woorden en kijk hoeveel matchen in de omschrijving
      const words = pNaam.split(/\s+/).filter(w => w.length > 3);
      const score = words.filter(w => lower.includes(w)).length;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    // Alleen koppelen als er echt een match is (minimaal 1 woord > 3 tekens)
    const product_id = bestScore > 0 ? best!.id : undefined;
    const product = bestScore > 0 ? {
      id: best!.id,
      naam: best!.naam,
      categorie: 'Overig' as const,
      eiwit_per_100g: best!.eiwit_per_100g,
      vet_per_100g: best!.vet_per_100g,
      kcal_per_100g: best!.kcal_per_100g,
      choline_mg_per_100g: best!.choline_mg_per_100g,
      zwangerschap_opmerking: undefined,
      aangemaakt_op: '',
    } : undefined;

    return {
      omschrijving,
      hoeveelheid_gram,
      eenheid,
      product_id,
      product,
      eiwit_handmatig: undefined,
      volgorde: i,
    } as ReceptIngredient;
  });
}
