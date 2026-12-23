import { formatEuro, formatKm } from '@/lib/cars';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import { bodyLabel, fuelLabel } from '@/lib/labels';
import { getSupabase } from '@/lib/supabase';

export type ShareCar = {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  mileage: number | null;
  city: string | null;
  price: number;
  image: string | null;
  specs: { fuelType: Parameters<typeof fuelLabel>[0] };
};

export function shareTitle(car: ShareCar): string {
  return `${brandLabel(car.brand)} ${modelLabel(car.model)}${car.year ? ` (${car.year})` : ''}`;
}

function facts(car: ShareCar): string {
  return [car.year || null, car.mileage ? formatKm(car.mileage) : null, car.specs.fuelType ? fuelLabel(car.specs.fuelType) : null, car.city || null]
    .filter(Boolean).join(' · ');
}

/** What the owner is looking for, as one short line. Empty when nothing was set. */
export async function wishLine(carId: string): Promise<string> {
  try {
    const { data, error } = await getSupabase().rpc('get_public_swap_wishes', { p_car_id: carId });
    if (error || !data) return '';
    const wishes = data as { money: string | null; body_types: string[] | null; favorite_models: string[] | null };
    const money: Record<string, string> = {
      none: 'bez doplate',
      receive: 'jeftiniji auto i doplatu',
      upgrade: 'skuplji auto, mogu da doplatim',
      similar: 'auto slične vrednosti',
      pay: 'mogu da doplatim',
    };
    const models = (wishes.favorite_models ?? []).slice(0, 3).map((key) => {
      const [brand, model] = key.split('::');
      return `${brandLabel(brand)} ${modelLabel(model ?? '')}`.trim();
    });
    const bodies = wishes.body_types ?? [];
    return [
      wishes.money ? money[wishes.money] : '',
      models.join(', '),
      bodies.length && bodies.length <= 3 ? bodies.map((type) => bodyLabel(type as Parameters<typeof bodyLabel>[0])).join(', ') : '',
    ].filter(Boolean).join('; ');
  } catch {
    return '';
  }
}

export function shareText(car: ShareCar, url: string, wishes: string): string {
  return [
    `Menjam ${brandLabel(car.brand)} ${modelLabel(car.model)}`,
    facts(car),
    `Vrednost: ${formatEuro(car.price)}`,
    wishes ? `Tražim: ${wishes}` : '',
    '',
    `Slike i ponude: ${url}`,
  ].filter((line, index) => line || index === 4).join('\n');
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    // A copy the page cached without CORS headers would taint the canvas.
    image.src = src.startsWith('http') ? `${src}${src.includes('?') ? '&' : '?'}share=1` : src;
  });
}

/** Wraps to at most `lines` rows and ends with an ellipsis when text is cut. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, lines: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word;
    if (ctx.measureText(next).width <= width || !row) row = next;
    else { rows.push(row); row = word; }
  }
  rows.push(row);
  if (rows.length <= lines) return rows;
  const kept = rows.slice(0, lines);
  let last = kept[lines - 1];
  while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
  kept[lines - 1] = `${last}…`;
  return kept;
}

/** A 1080x1350 picture (the tallest a Facebook feed shows uncropped). */
export async function renderShareImage(car: ShareCar, wishes: string): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const font = (weight: number, size: number) => `${weight} ${size}px ${family}`;
  await document.fonts?.ready;
  const [photo, logo] = await Promise.all([loadImage(car.image ?? ''), loadImage('/brand/autotrampa-dark.svg')]);

  ctx.fillStyle = '#0a1122';
  ctx.fillRect(0, 0, 1080, 1350);
  if (photo) {
    const scale = Math.max(1080 / photo.width, 720 / photo.height);
    const w = photo.width * scale;
    const h = photo.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1080, 720);
    ctx.clip();
    ctx.drawImage(photo, (1080 - w) / 2, (720 - h) / 2, w, h);
    ctx.restore();
  }

  ctx.textBaseline = 'alphabetic';
  ctx.font = font(800, 38);
  const badge = 'MENJAM';
  ctx.fillStyle = '#F58A38';
  ctx.fillRect(64, 684, ctx.measureText(badge).width + 56, 72);
  ctx.fillStyle = '#0a1122';
  ctx.fillText(badge, 92, 733);

  ctx.fillStyle = '#ffffff';
  ctx.font = font(800, 68);
  const [title] = wrap(ctx, `${brandLabel(car.brand)} ${modelLabel(car.model)}`, 952, 1);
  ctx.fillText(title, 64, 848);
  ctx.fillStyle = '#b8c0d0';
  ctx.font = font(500, 36);
  ctx.fillText(wrap(ctx, facts(car), 952, 1)[0], 64, 908);
  ctx.fillStyle = '#F58A38';
  ctx.font = font(800, 76);
  ctx.fillText(formatEuro(car.price), 64, 1010);
  if (wishes) {
    ctx.fillStyle = '#ffffff';
    ctx.font = font(500, 36);
    wrap(ctx, `Tražim: ${wishes}`, 952, 2).forEach((line, index) => ctx.fillText(line, 64, 1080 + index * 48));
  }

  ctx.fillStyle = '#1b2438';
  ctx.fillRect(64, 1178, 952, 2);
  if (logo) ctx.drawImage(logo, 64, 1222, 372, 76);
  ctx.fillStyle = '#b8c0d0';
  ctx.font = font(600, 32);
  ctx.textAlign = 'right';
  ctx.fillText('Pošalji svoju ponudu', 1016, 1272);

  return new Promise((resolve) => {
    try { canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9); }
    catch { resolve(null); }
  });
}
