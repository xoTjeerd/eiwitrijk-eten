export type Categorie = 'Ontbijt' | 'Lunch' | 'Avondeten' | 'Weekend prep' | 'Tussendoor';
export type ProductCategorie = 'Vis' | 'Vlees' | 'Zuivel en ei' | 'Plantaardig' | 'Groenten' | 'Granen' | 'Overig';
export type Fase = 'trimester1' | 'trimester23' | 'borstvoeding' | 'geen';
export type Maaltijd = 'ontbijt' | 'lunch' | 'tussendoor' | 'avondeten';

export interface Product {
  id: number;
  naam: string;
  categorie: ProductCategorie;
  eiwit_per_100g: number;
  vet_per_100g: number;
  kcal_per_100g: number;
  choline_mg_per_100g?: number;
  zwangerschap_opmerking?: string;
  aangemaakt_op: string;
}

export interface ReceptIngredient {
  id?: number;
  recept_id?: number;
  product_id?: number;
  omschrijving: string;
  hoeveelheid_gram?: number;
  eiwit_handmatig?: number;
  eenheid?: string;
  volgorde: number;
  product?: Product;
}

export interface Recept {
  id: number;
  titel: string;
  categorie: Categorie;
  bron?: string;
  bron_url?: string;
  porties: number;
  bereidingstijd_min: number;
  tijd_toelichting?: string;
  kindvriendelijk: boolean;
  kindvriendelijk_toelichting?: string;
  bereidingsstappen: string[];
  tip?: string;
  foto_pad?: string;
  foto_data?: string;
  favoriet: boolean;
  aangemaakt_op: string;
  ingredienten?: ReceptIngredient[];
}

export interface DagplanItem {
  id: number;
  datum: string;
  maaltijd: Maaltijd;
  recept_id: number;
  aantal_porties: number;
  recept?: Recept;
}

export interface Instellingen {
  gewicht_kg?: number;
  fase: Fase;
  eiwitdoel_g?: number;
  eiwitdoel_handmatig: boolean;
}

export interface Voedingswaarden {
  eiwit_g: number;
  vet_g: number;
  kcal: number;
  choline_mg: number;
}
