import { COLOR_SNAP_TARGETS } from '../data/gameContent';

export interface AnalyzedColorPhoto {
  imageDataUrl: string;
  matchScore: number; // 0..100
  coveragePct: number; // 0..100
  detectedHex: string;
  detectedColorName: string;
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const rl = srgbToLinear(r);
  const gl = srgbToLinear(g);
  const bl = srgbToLinear(b);

  // D65 XYZ
  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE(lab1: [number, number, number], lab2: [number, number, number]): number {
  const dL = lab1[0] - lab2[0];
  const da = lab1[1] - lab2[1];
  const db = lab1[2] - lab2[2];
  return Math.sqrt(dL * dL + da * da + db * db);
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function classifyRgbName(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;

  if (max < 48) return '漆黑炭色';
  if (sat < 0.14 && max > 205) return '純白色';
  if (sat < 0.16) return max > 135 ? '灰白色' : '暗灰色';

  const lab = rgbToLab(r, g, b);
  let bestName = '神秘雜色';
  let bestDist = Infinity;
  for (const t of COLOR_SNAP_TARGETS) {
    const d = deltaE(lab, rgbToLab(t.rgb[0], t.rgb[1], t.rgb[2]));
    if (d < bestDist) {
      bestDist = d;
      bestName = t.name;
    }
  }
  return bestName;
}

export async function analyzePhotoForColor(
  file: File,
  targetRgb: [number, number, number],
): Promise<AnalyzedColorPhoto> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('無法讀取相片'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('無法解析相片'));
    el.src = dataUrl;
  });

  // Resize into compact 240x180 canvas so Supabase JSON stays lightweight (~6-11 KB JPEG)
  const targetW = 240;
  const targetH = 180;
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('瀏覽器唔支援圖片分析');
  }

  // Center-crop cover draw
  const scale = Math.max(targetW / img.width, targetH / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.drawImage(img, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);

  const imageDataUrl = canvas.toDataURL('image/jpeg', 0.56);
  const pixels = ctx.getImageData(0, 0, targetW, targetH).data;
  const targetLab = rgbToLab(targetRgb[0], targetRgb[1], targetRgb[2]);

  // Target is achromatic (white/black) vs chromatic?
  const targetMax = Math.max(...targetRgb);
  const targetMin = Math.min(...targetRgb);
  const isTargetChromatic = targetMax - targetMin > 35;

  let weightedScoreSum = 0;
  let weightSum = 0;
  let matchingPixels = 0;
  let totalSampled = 0;

  let centerR = 0;
  let centerG = 0;
  let centerB = 0;
  let centerCount = 0;

  // Sample every 2nd pixel for instant speed on mobile
  for (let y = 0; y < targetH; y += 2) {
    for (let x = 0; x < targetW; x += 2) {
      const idx = (y * targetW + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      const inCenter =
        x >= targetW * 0.18 &&
        x <= targetW * 0.82 &&
        y >= targetH * 0.18 &&
        y <= targetH * 0.82;

      if (inCenter) {
        centerR += r;
        centerG += g;
        centerB += b;
        centerCount++;
      }

      const lab = rgbToLab(r, g, b);
      const dist = deltaE(lab, targetLab);
      const weight = inCenter ? 2.2 : 1.0;

      // Convert Lab deltaE to 0..1 pixel closeness
      // Threshold tuned for indoor phone camera lighting variations
      const tolerance = isTargetChromatic ? 48 : 34;
      const closeness = Math.max(0, 1 - dist / tolerance);

      weightedScoreSum += closeness * weight;
      weightSum += weight;
      if (dist < (isTargetChromatic ? 36 : 26)) {
        matchingPixels++;
      }
      totalSampled++;
    }
  }

  const coveragePct = totalSampled > 0 ? Math.round((matchingPixels / totalSampled) * 100) : 0;
  const avgCloseness = weightSum > 0 ? weightedScoreSum / weightSum : 0;

  // Blend average closeness + strong coverage bonus so close-up shots of the exact color score 85-99
  const rawScore = avgCloseness * 72 + Math.min(1, coveragePct / 55) * 28;
  const matchScore = Math.max(1, Math.min(99, Math.round(rawScore)));

  const avgR = centerCount > 0 ? centerR / centerCount : 128;
  const avgG = centerCount > 0 ? centerG / centerCount : 128;
  const avgB = centerCount > 0 ? centerB / centerCount : 128;

  return {
    imageDataUrl,
    matchScore,
    coveragePct,
    detectedHex: rgbToHex(avgR, avgG, avgB),
    detectedColorName: classifyRgbName(avgR, avgG, avgB),
  };
}
