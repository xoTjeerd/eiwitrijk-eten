// Schaalt de hoeveelheden in een ingrediëntomschrijving mee met het aantal porties.
// Werkt voor grammen, milliliters, lepels, aantallen, breuken (½, ¼ …), decimalen (1,5)
// en bereiken (1-2 el). Percentages, centimeters en "voor N porties" worden niet geschaald.

const BREUKEN: Record<string, number> = {
  '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3,
  '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8,
};
const BREUK_TEKENS = '½¼¾⅓⅔⅛⅜⅝⅞';
const GETAL = `(?:\\d+(?:[.,]\\d+)?[${BREUK_TEKENS}]?|[${BREUK_TEKENS}])`;
const HOEVEELHEID = new RegExp(
  `(?<![\\w.,])(${GETAL})(?:(\\s*[-–]\\s*)(${GETAL}))?(?!\\d)(\\s*)(%|cm\\b|°|porties?\\b|personen\\b)?`,
  'g',
);
const GEWICHT_ERNA = /^(g|gr|gram|kg|ml|l|liter)\b/i;
const VAAG_BEGIN = /^(handje|snufje|kneepje|teentje|bosje|tijmtakje|scheutje)\b/i;

function leesGetal(s: string): number {
  const laatste = s[s.length - 1];
  if (BREUKEN[laatste] !== undefined) {
    const heel = s.slice(0, -1);
    return (heel ? parseFloat(heel.replace(',', '.')) : 0) + BREUKEN[laatste];
  }
  return parseFloat(s.replace(',', '.'));
}

function metKomma(x: number, decimalen: number): string {
  const f = 10 ** decimalen;
  return String(Math.round(x * f) / f).replace('.', ',');
}

const KANDIDATEN: [number, string][] = [
  [0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'],
  [2 / 3, '⅔'], [3 / 4, '¾'], [1, ''],
];

export function formatHoeveelheid(x: number, isGewicht: boolean): string {
  if (x >= 10) return String(Math.round(x));
  if (isGewicht) return metKomma(x, 1);
  const heel = Math.floor(x);
  const rest = x - heel;
  let beste = KANDIDATEN[0];
  for (const k of KANDIDATEN) {
    if (Math.abs(k[0] - rest) < Math.abs(beste[0] - rest)) beste = k;
  }
  if (Math.abs(beste[0] - rest) > 0.05) return metKomma(x, 1);
  const geheel = heel + (beste[0] === 1 ? 1 : 0);
  if (beste[1] === '') return geheel === 0 ? metKomma(x, 2) : String(geheel);
  return geheel === 0 ? beste[1] : `${geheel}${beste[1]}`;
}

export function schaalIngredient(
  tekst: string,
  factor: number,
  origPorties: number,
  nieuwPorties: number,
): string {
  if (!tekst || factor === 1 || !(factor > 0)) return tekst;
  // Hoeveelheden die per portie zijn opgegeven blijven gelijk.
  if (/per\s+(portie|persoon)/i.test(tekst)) return tekst;

  let resultaat = tekst.replace(
    HOEVEELHEID,
    (match, a: string, sep: string | undefined, b: string | undefined, ws: string, overslaan: string | undefined, offset: number, str: string) => {
      const ervoor = str.slice(0, offset);
      if (/voor\s+$/i.test(ervoor)) {
        // "totaal voor 2" / "voor 3 porties": pas aan naar het nieuwe aantal porties.
        if (!sep && leesGetal(a) === origPorties) {
          return `${nieuwPorties}${ws}${overslaan ?? ''}`;
        }
        return match;
      }
      if (overslaan) return match;
      const erna = str.slice(offset + match.length);
      const isGewicht = GEWICHT_ERNA.test(erna);
      const nieuwA = formatHoeveelheid(leesGetal(a) * factor, isGewicht);
      if (sep && b) {
        const nieuwB = formatHoeveelheid(leesGetal(b) * factor, isGewicht);
        return `${nieuwA}${sep}${nieuwB}${ws}`;
      }
      return `${nieuwA}${ws}`;
    },
  );

  // "Handje spinazie", "Snufje zout" → "2× handje spinazie"
  if (VAAG_BEGIN.test(resultaat)) {
    resultaat = `${formatHoeveelheid(factor, false)}× ${resultaat[0].toLowerCase()}${resultaat.slice(1)}`;
  }
  return resultaat;
}
