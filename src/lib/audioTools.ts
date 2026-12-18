/**
 * Pure Web Audio API utilities for:
 * 1. Recording short clips + reversing PCM audio to compact 8kHz mono 8-bit WAV dataURLs
 * 2. Real-time calibrated microphone dB metering (for Long Note, Decibel Sniper, Don't Laugh)
 */

function writeAscii(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Encodes Float32 mono samples (-1..1) into an 8-bit unsigned PCM WAV Data URL.
 * At 8000 Hz mono 8-bit: 3.5 seconds = 28 KB raw (~37 KB base64) — fast over Supabase Realtime
 * and plays natively in <audio> on iOS Safari & Android Chrome.
 */
function encodeMono8BitWavDataUrl(samples: Float32Array, sampleRate: number): string {
  const dataLen = samples.length;
  const buffer = new ArrayBuffer(44 + dataLen);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLen, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, 1, true); // NumChannels = 1
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // ByteRate = SampleRate * 1 * 1
  view.setUint16(32, 1, true); // BlockAlign
  view.setUint16(34, 8, true); // BitsPerSample = 8
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataLen, true);

  // Normalize peak gently so phone playback is loud and crisp
  let peak = 0.05;
  for (let i = 0; i < dataLen; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  const gain = Math.min(3.5, 0.92 / peak);

  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < dataLen; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] * gain));
    bytes[44 + i] = Math.round((v + 1) * 127.5);
  }

  // Convert bytes to base64
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function downsampleAndTrim(audioBuffer: AudioBuffer, targetRate = 8000, maxSec = 3.6): Float32Array {
  const ch0 = audioBuffer.getChannelData(0);
  const srcRate = audioBuffer.sampleRate;
  const maxSrcSamples = Math.min(ch0.length, Math.floor(srcRate * maxSec));

  // Lightly trim leading/trailing dead silence
  let start = 0;
  let end = maxSrcSamples - 1;
  while (start < end && Math.abs(ch0[start]) < 0.012) start++;
  while (end > start && Math.abs(ch0[end]) < 0.012) end--;
  // Keep small 80ms padding
  const pad = Math.floor(srcRate * 0.08);
  start = Math.max(0, start - pad);
  end = Math.min(maxSrcSamples - 1, end + pad);

  const trimmedLen = Math.max(1, end - start + 1);
  const ratio = srcRate / targetRate;
  const outLen = Math.max(targetRate * 0.25, Math.floor(trimmedLen / ratio));
  const out = new Float32Array(Math.floor(outLen));

  for (let i = 0; i < out.length; i++) {
    const srcIdx = start + Math.min(trimmedLen - 1, Math.floor(i * ratio));
    out[i] = ch0[srcIdx];
  }
  return out;
}

export async function decodeBlobToForwardAndReversedWav(
  blob: Blob,
): Promise<{ originalUrl: string; reversedUrl: string }> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const forward = downsampleAndTrim(decoded, 8000, 3.6);
    const reversed = new Float32Array(forward.length);
    for (let i = 0; i < forward.length; i++) {
      reversed[i] = forward[forward.length - 1 - i];
    }
    return {
      originalUrl: encodeMono8BitWavDataUrl(forward, 8000),
      reversedUrl: encodeMono8BitWavDataUrl(reversed, 8000),
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

export interface MicDbHandle {
  stop: () => void;
}

/**
 * Starts real-time microphone volume metering on a human-friendly 35..100 dB scale.
 */
export async function startMicDbMeter(onSample: (db: number) => void): Promise<MicDbHandle> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('瀏覽器唔支援咪高峰收音');
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.35;
  source.connect(analyser);

  const data = new Float32Array(analyser.fftSize);
  let stopped = false;
  let rafId = 0;
  let smoothedDb = 42;

  const tick = () => {
    if (stopped) return;
    analyser.getFloatTimeDomainData(data);
    let sumSq = 0;
    for (let i = 0; i < data.length; i++) {
      sumSq += data[i] * data[i];
    }
    const rms = Math.sqrt(sumSq / data.length);
    // Map RMS (~0.002 quiet room -> ~0.35 loud shout) into intuitive 35..100 dB range
    const rawDb = rms > 0.0001 ? 94 + 20 * Math.log10(rms) : 35;
    const clamped = Math.max(35, Math.min(100, rawDb));
    smoothedDb = smoothedDb * 0.45 + clamped * 0.55;
    onSample(Math.round(smoothedDb * 10) / 10);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  return {
    stop: () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close().catch(() => {});
    },
  };
}
