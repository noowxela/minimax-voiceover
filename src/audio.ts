// Helpers for combining MP3 segments (all generated as 32 kHz / mono / 128 kbps CBR).
export function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
// One silent MPEG-1 Layer III frame @ 32 kHz, 128 kbps, mono = 576 bytes = 36 ms.
function silentFrame(): Uint8Array { const f = new Uint8Array(576); f.set([0xff, 0xfb, 0x98, 0xc0]); return f; }
export function silence(ms: number): Uint8Array {
  const frames = Math.max(0, Math.round(ms / 36));
  const fr = silentFrame(); const out = new Uint8Array(frames * fr.length);
  for (let i = 0; i < frames; i++) out.set(fr, i * fr.length);
  return out;
}
export function concatMp3(parts: Uint8Array[], gapMs: number): Uint8Array {
  const gap = silence(gapMs);
  const pieces: Uint8Array[] = [];
  parts.forEach((p, i) => { if (i > 0 && gap.length) pieces.push(gap); pieces.push(p); });
  const out = new Uint8Array(pieces.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of pieces) { out.set(p, o); o += p.length; }
  return out;
}
export function mp3Url(bytes: Uint8Array): string {
  return URL.createObjectURL(new Blob([bytes as BlobPart], { type: "audio/mpeg" }));
}
