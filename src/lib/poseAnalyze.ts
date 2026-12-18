import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { HoleWallShapeDef } from '../data/gameContent';

export interface AnalyzedHolePose {
  imageDataUrl: string;
  score: number; // 0..100
  passed: boolean;
  insidePct: number; // 0..100
  hitParts: string[];
  usedAi: boolean;
  roast: string;
}

const KEY_LANDMARKS: { idx: number; label: string; weight: number }[] = [
  { idx: 0, label: '頭部', weight: 1.5 },
  { idx: 11, label: '左膊頭', weight: 1.2 },
  { idx: 12, label: '右膊頭', weight: 1.2 },
  { idx: 13, label: '左手肘', weight: 1.1 },
  { idx: 14, label: '右手肘', weight: 1.1 },
  { idx: 15, label: '左手腕', weight: 1.2 },
  { idx: 16, label: '右手腕', weight: 1.2 },
  { idx: 23, label: '左腰側', weight: 1.0 },
  { idx: 24, label: '右腰側', weight: 1.0 },
  { idx: 25, label: '左膝蓋', weight: 1.1 },
  { idx: 26, label: '右膝蓋', weight: 1.1 },
  { idx: 27, label: '左腳踝', weight: 1.2 },
  { idx: 28, label: '右腳踝', weight: 1.2 },
];

const POSE_LINKS: [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

const landmarkerCache: { solo?: Promise<PoseLandmarker | null>; duo?: Promise<PoseLandmarker | null> } = {};

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => {
      window.setTimeout(() => resolve(null), ms);
    }),
  ]);
}

async function getPoseLandmarker(mode: 'solo' | 'duo'): Promise<PoseLandmarker | null> {
  if (!landmarkerCache[mode]) {
    landmarkerCache[mode] = (async () => {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm',
        );
        const landmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          numPoses: mode === 'duo' ? 2 : 1,
          minPoseDetectionConfidence: 0.35,
          minPosePresenceConfidence: 0.35,
        });
        return landmarker;
      } catch {
        return null;
      }
    })();
  }
  return withTimeout(landmarkerCache[mode]!, 9000);
}

function buildHoleRoast(
  score: number,
  passed: boolean,
  hitParts: string[],
  usedAi: boolean,
  mode: 'solo' | 'duo',
): string {
  if (!usedAi) {
    return passed
      ? `🎉 輪廓疊圖過關（${score} 分）！動作夠晒貼合個洞口，過牆成功！`
      : `💦 輪廓比對只得 ${score} 分！睇落有啲位撞爆發泡膠牆，罰飲定俾全場上訴睇大電視相！`;
  }
  if (passed && score >= 88) {
    return mode === 'duo'
      ? `🔥 雙人神級合體！${score} 分絲毫不差穿過個洞，獎門人都要起身拍手！`
      : `🔥 滿分柔術大師！${score} 分連隻手指尾都冇掂牆，完美穿牆過關！`;
  }
  if (passed) {
    return hitParts.length > 0
      ? `😅 驚險過關（${score} 分）！雖然「${hitParts.slice(0, 2).join('、')}」輕輕擦邊，但好彩冇撼爆牆！`
      : `👏 靚呀！${score} 分穩穩陣陣塞晒入個洞口，成功過關！`;
  }
  if (hitParts.length > 0) {
    return `💦 撞牆落水（${score} 分）！你嘅【${hitParts.slice(0, 3).join('、')}】凸咗出界直接撼爆塊發泡膠牆，乖乖罰飲 1 杯！`;
  }
  return `💦 系統只得 ${score} 分！成個人企得太遠或者擺錯 Pose，當撞牆落水罰飲 1 杯！`;
}

function drawWallOverlay(ctx: CanvasRenderingContext2D, shape: HoleWallShapeDef, w: number, h: number) {
  ctx.save();
  const outerAndHole = new Path2D(`M 0 0 H ${w} V ${h} H 0 Z ${shape.holePathD}`);
  ctx.fillStyle = 'rgba(12, 92, 128, 0.56)';
  ctx.fill(outerAndHole, 'evenodd');

  // Subtle foam wall grid texture
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.clip(outerAndHole, 'evenodd');
  for (let x = 20; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 20; y < h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  // Neon cutout rim
  ctx.save();
  const holePath = new Path2D(shape.holePathD);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(56, 189, 248, 0.8)';
  ctx.shadowBlur = 8;
  ctx.stroke(holePath);
  ctx.restore();
}

export async function analyzeHoleWallCapture(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  shape: HoleWallShapeDef,
  mirrorHorizontal = false,
): Promise<AnalyzedHolePose> {
  const W = 320;
  const H = 240;

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = W;
  rawCanvas.height = H;
  const rawCtx = rawCanvas.getContext('2d');
  if (!rawCtx) {
    throw new Error('瀏覽器唔支援圖像分析');
  }

  const srcW =
    source instanceof HTMLVideoElement
      ? source.videoWidth || W
      : source instanceof HTMLImageElement
        ? source.naturalWidth || source.width || W
        : source.width;
  const srcH =
    source instanceof HTMLVideoElement
      ? source.videoHeight || H
      : source instanceof HTMLImageElement
        ? source.naturalHeight || source.height || H
        : source.height;

  const scale = Math.max(W / srcW, H / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (W - drawW) / 2;
  const dy = (H - drawH) / 2;

  rawCtx.save();
  if (mirrorHorizontal) {
    rawCtx.translate(W, 0);
    rawCtx.scale(-1, 1);
  }
  rawCtx.drawImage(source, dx, dy, drawW, drawH);
  rawCtx.restore();

  // Prepare output composite canvas
  const outCanvas = document.createElement('canvas');
  outCanvas.width = W;
  outCanvas.height = H;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('瀏覽器唔支援合成畫面');
  }
  outCtx.drawImage(rawCanvas, 0, 0);

  const holePath = new Path2D(shape.holePathD);
  // Check hit test with a tiny forgiveness tolerance radius (6px) around the joint
  const isPointInHoleWithTolerance = (px: number, py: number): boolean => {
    const offsets = [
      [0, 0],
      [6, 0],
      [-6, 0],
      [0, 6],
      [0, -6],
    ];
    for (const [ox, oy] of offsets) {
      if (outCtx.isPointInPath(holePath, px + ox, py + oy)) return true;
    }
    return false;
  };

  // Overlay the foam wall first
  drawWallOverlay(outCtx, shape, W, H);

  // Attempt MediaPipe PoseLandmarker detection
  const landmarker = await getPoseLandmarker(shape.mode);
  let usedAi = false;
  let score = 0;
  let insidePct = 0;
  const hitPartsSet = new Set<string>();

  if (landmarker) {
    try {
      const detection = landmarker.detect(rawCanvas);
      const poses = detection.landmarks ?? [];
      if (poses.length > 0) {
        usedAi = true;
        let totalWeight = 0;
        let insideWeight = 0;
        const allPts: { x: number; y: number }[] = [];

        poses.forEach((landmarks, poseIdx) => {
          // Draw skeleton lines
          outCtx.save();
          outCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
          outCtx.lineWidth = 2.2;
          for (const [a, b] of POSE_LINKS) {
            const la = landmarks[a];
            const lb = landmarks[b];
            if (!la || !lb) continue;
            if ((la.visibility ?? 1) < 0.35 || (lb.visibility ?? 1) < 0.35) continue;
            outCtx.beginPath();
            outCtx.moveTo(la.x * W, la.y * H);
            outCtx.lineTo(lb.x * W, lb.y * H);
            outCtx.stroke();
          }
          outCtx.restore();

          for (const spec of KEY_LANDMARKS) {
            const lm = landmarks[spec.idx];
            if (!lm || (lm.visibility ?? 1) < 0.35) continue;
            const px = lm.x * W;
            const py = lm.y * H;
            allPts.push({ x: lm.x, y: lm.y });
            totalWeight += spec.weight;

            const safe = isPointInHoleWithTolerance(px, py);
            if (safe) {
              insideWeight += spec.weight;
              outCtx.save();
              outCtx.fillStyle = '#34d399';
              outCtx.beginPath();
              outCtx.arc(px, py, 3.6, 0, Math.PI * 2);
              outCtx.fill();
              outCtx.restore();
            } else {
              const prefix = poses.length > 1 ? `P${poseIdx + 1}` : '';
              hitPartsSet.add(`${prefix}${spec.label}`);
              // Dramatic red collision ring + X mark!
              outCtx.save();
              outCtx.strokeStyle = '#ef4444';
              outCtx.fillStyle = 'rgba(239, 68, 68, 0.28)';
              outCtx.lineWidth = 2.6;
              outCtx.beginPath();
              outCtx.arc(px, py, 10, 0, Math.PI * 2);
              outCtx.fill();
              outCtx.stroke();

              outCtx.strokeStyle = '#ffffff';
              outCtx.lineWidth = 2;
              outCtx.beginPath();
              outCtx.moveTo(px - 4, py - 4);
              outCtx.lineTo(px + 4, py + 4);
              outCtx.moveTo(px + 4, py - 4);
              outCtx.lineTo(px - 4, py + 4);
              outCtx.stroke();
              outCtx.restore();
            }
          }
        });

        insidePct = totalWeight > 0 ? Math.round((insideWeight / totalWeight) * 100) : 0;

        // Check how well body points reach target anchors (prevents tiny figure cheating)
        let anchorHits = 0;
        for (const anchor of shape.targetAnchors) {
          const minDist = allPts.reduce(
            (best, pt) => Math.min(best, Math.hypot(pt.x - anchor.x, pt.y - anchor.y)),
            Infinity,
          );
          if (minDist <= 0.22) anchorHits += 1;
          else if (minDist <= 0.34) anchorHits += 0.5;
        }
        const anchorPct = shape.targetAnchors.length > 0 ? (anchorHits / shape.targetAnchors.length) * 100 : 80;

        // Duo penalty if only 1 person detected in duo mode
        const duoFactor = shape.mode === 'duo' && poses.length < 2 ? 0.72 : 1;
        score = Math.max(5, Math.min(99, Math.round((insidePct * 0.72 + anchorPct * 0.28) * duoFactor)));
      }
    } catch {
      usedAi = false;
    }
  }

  // Fallback silhouette/contrast scoring if MediaPipe didn't detect a pose or failed to load
  if (!usedAi) {
    const imgData = rawCtx.getImageData(0, 0, W, H).data;
    let holeEdgeSum = 0;
    let holeSamples = 0;
    let rimEdgeSum = 0;
    let rimSamples = 0;

    for (let y = 8; y < H - 8; y += 6) {
      for (let x = 8; x < W - 8; x += 6) {
        const idx = (y * W + x) * 4;
        const rIdx = (y * W + (x + 4)) * 4;
        const lumDiff =
          Math.abs(imgData[idx] - imgData[rIdx]) +
          Math.abs(imgData[idx + 1] - imgData[rIdx + 1]) +
          Math.abs(imgData[idx + 2] - imgData[rIdx + 2]);
        if (outCtx.isPointInPath(holePath, x, y)) {
          holeEdgeSum += lumDiff;
          holeSamples++;
        } else {
          rimEdgeSum += lumDiff;
          rimSamples++;
        }
      }
    }
    const holeAvg = holeSamples > 0 ? holeEdgeSum / holeSamples : 20;
    const rimAvg = rimSamples > 0 ? rimEdgeSum / rimSamples : 20;
    const ratio = holeAvg / Math.max(8, rimAvg);
    insidePct = Math.max(40, Math.min(95, Math.round(52 + (ratio - 0.8) * 38)));
    score = insidePct;
  }

  const hitParts = Array.from(hitPartsSet);
  const passed = score >= 68 && hitParts.length <= 2;

  // Stamp verdict badge on bottom of composite image
  outCtx.save();
  outCtx.fillStyle = passed ? 'rgba(16, 185, 129, 0.88)' : 'rgba(239, 68, 68, 0.9)';
  outCtx.fillRect(8, H - 30, 148, 22);
  outCtx.fillStyle = '#ffffff';
  outCtx.font = 'bold 12px sans-serif';
  outCtx.fillText(passed ? `PASS ${score}分` : `SPLASH ${score}分`, 16, H - 15);
  outCtx.restore();

  const imageDataUrl = outCanvas.toDataURL('image/jpeg', 0.62);
  return {
    imageDataUrl,
    score,
    passed,
    insidePct,
    hitParts,
    usedAi,
    roast: buildHoleRoast(score, passed, hitParts, usedAi, shape.mode),
  };
}

export async function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('無法讀取相片'));
    reader.readAsDataURL(file);
  });
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('無法載入相片'));
    img.src = dataUrl;
  });
}
