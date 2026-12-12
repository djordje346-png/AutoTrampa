import type { Car } from '@/types';

/**
 * Pages for the searches people actually type: "zamena auta Beograd",
 * "zamena BMW". One route, /zamena-auta/[slug], serves both cities and brands.
 * Each entry carries the grammatical forms the copy needs, so the text reads
 * as written Serbian rather than "Zamena auta Beograd".
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://autotrampa.vercel.app').replace(/\/$/, '');

export interface CityPage {
  kind: 'city';
  slug: string;
  name: string;
  /** "u Beogradu" */
  locative: string;
  /** "iz Beograda" */
  genitive: string;
}

export interface BrandPage {
  kind: 'brand';
  slug: string;
  name: string;
  /** Brand names as they are stored on listings. */
  match: string[];
}

export type SeoPage = CityPage | BrandPage;

export const SEO_CITIES: CityPage[] = [
  { kind: 'city', slug: 'beograd', name: 'Beograd', locative: 'u Beogradu', genitive: 'iz Beograda' },
  { kind: 'city', slug: 'novi-sad', name: 'Novi Sad', locative: 'u Novom Sadu', genitive: 'iz Novog Sada' },
  { kind: 'city', slug: 'nis', name: 'Niš', locative: 'u Nišu', genitive: 'iz Niša' },
  { kind: 'city', slug: 'kragujevac', name: 'Kragujevac', locative: 'u Kragujevcu', genitive: 'iz Kragujevca' },
  { kind: 'city', slug: 'subotica', name: 'Subotica', locative: 'u Subotici', genitive: 'iz Subotice' },
  { kind: 'city', slug: 'zrenjanin', name: 'Zrenjanin', locative: 'u Zrenjaninu', genitive: 'iz Zrenjanina' },
  { kind: 'city', slug: 'pancevo', name: 'Pančevo', locative: 'u Pančevu', genitive: 'iz Pančeva' },
  { kind: 'city', slug: 'cacak', name: 'Čačak', locative: 'u Čačku', genitive: 'iz Čačka' },
  { kind: 'city', slug: 'kraljevo', name: 'Kraljevo', locative: 'u Kraljevu', genitive: 'iz Kraljeva' },
  { kind: 'city', slug: 'leskovac', name: 'Leskovac', locative: 'u Leskovcu', genitive: 'iz Leskovca' },
  { kind: 'city', slug: 'smederevo', name: 'Smederevo', locative: 'u Smederevu', genitive: 'iz Smedereva' },
  { kind: 'city', slug: 'sabac', name: 'Šabac', locative: 'u Šapcu', genitive: 'iz Šapca' },
  { kind: 'city', slug: 'valjevo', name: 'Valjevo', locative: 'u Valjevu', genitive: 'iz Valjeva' },
];

export const SEO_BRANDS: BrandPage[] = [
  { kind: 'brand', slug: 'volkswagen', name: 'Volkswagen', match: ['Volkswagen', 'VW'] },
  { kind: 'brand', slug: 'audi', name: 'Audi', match: ['Audi'] },
  { kind: 'brand', slug: 'bmw', name: 'BMW', match: ['BMW'] },
  { kind: 'brand', slug: 'mercedes-benz', name: 'Mercedes-Benz', match: ['Mercedes-Benz', 'Mercedes'] },
  { kind: 'brand', slug: 'opel', name: 'Opel', match: ['Opel'] },
  { kind: 'brand', slug: 'skoda', name: 'Škoda', match: ['Skoda', 'Škoda'] },
  { kind: 'brand', slug: 'peugeot', name: 'Peugeot', match: ['Peugeot'] },
  { kind: 'brand', slug: 'renault', name: 'Renault', match: ['Renault'] },
  { kind: 'brand', slug: 'ford', name: 'Ford', match: ['Ford'] },
  { kind: 'brand', slug: 'toyota', name: 'Toyota', match: ['Toyota'] },
  { kind: 'brand', slug: 'fiat', name: 'Fiat', match: ['Fiat'] },
  { kind: 'brand', slug: 'citroen', name: 'Citroën', match: ['Citroen', 'Citroën'] },
  { kind: 'brand', slug: 'mazda', name: 'Mazda', match: ['Mazda'] },
];

export const SEO_PAGES: SeoPage[] = [...SEO_CITIES, ...SEO_BRANDS];

export const seoPage = (slug: string) => SEO_PAGES.find(page => page.slug === slug) ?? null;

/** Lower case without diacritics, so "Niš", "nis" and "NIŠ" compare equal. */
const plain = (value: string | null | undefined) =>
  (value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'dj').toLowerCase().trim();

export function matchesSeoPage(car: Car, page: SeoPage): boolean {
  if (page.kind === 'brand') return page.match.some(name => plain(name) === plain(car.brand));
  const city = plain(car.city || car.owner?.city);
  return city === plain(page.name) || city.startsWith(`${plain(page.name)},`);
}

/** Page title as it appears in Google. */
export function seoTitle(page: SeoPage) {
  return page.kind === 'city'
    ? `Zamena automobila ${page.locative}, trampa auta uz doplatu`
    : `Zamena ${page.name} automobila, trampa uz doplatu`;
}

export function seoHeading(page: SeoPage) {
  return page.kind === 'city' ? `Zamena automobila ${page.locative}` : `Zamena ${page.name} automobila`;
}

export function seoDescription(page: SeoPage) {
  return page.kind === 'city'
    ? `Oglasi za zamenu automobila ${page.locative} i okolini. Ponudi svoj auto u zamenu, vidi ko kome doplaćuje i dogovori se direktno sa vlasnikom, bez provizije.`
    : `${page.name} automobili ponuđeni u zamenu. Ponudi svoj auto za ${page.name} ili zameni svoj ${page.name} za drugi auto, uz jasnu doplatu i bez provizije.`;
}

/** Two short paragraphs above the listings, written for the person, not for the crawler. */
export function seoIntro(page: SeoPage): string[] {
  if (page.kind === 'city') {
    return [
      `Tražiš drugi auto ${page.locative}, a ne želiš prvo da prodaješ svoj? Na AutoTrampi vlasnici ${page.genitive} i okoline nude svoje automobile u zamenu, pa umesto oglasa „prodajem“ odmah vidiš ko je spreman na trampu.`,
      'Kad dodaš svoj auto, kod svakog oglasa piše da li je zamena ravna, da li ti vlasnik doplaćuje ili ti doplaćuješ, i koliko. Ponudu šalješ jednim dodirom, a sve ostalo dogovarate direktno.',
    ];
  }
  return [
    `Ovde su na jednom mestu ${page.name} automobili čiji vlasnici traže zamenu. Ako želiš ${page.name}, ponudi svoj auto, a razliku u vrednosti vidiš pre nego što pošalješ ponudu.`,
    `Voziš ${page.name} i želiš nešto drugo? Dodaj ga besplatno: drugi vlasnici će ga videti kao moguću zamenu, a ti ćeš kod svakog oglasa videti koliko bi neko doplatio, ili koliko bi ti doplatio.`,
  ];
}
