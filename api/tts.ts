// Vercel serverless function: POST /api/tts  (also GET for config).
// Proxies to MiniMax Synchronous TTS: POST {base}/v1/t2a_v2  (Authorization: Bearer <key>)
// Docs: https://platform.minimax.io/docs/api-reference/speech-t2a-http
// Key sources: x-minimax-key header (BYOK from the browser) or MINIMAX_API_KEY env. Never logged or echoed.
import { Mp3Encoder } from "@breezystack/lamejs";

const MODELS = ["speech-2.8-turbo", "speech-2.8-hd"] as const;
const EMOTIONS = ["happy", "sad", "angry", "fearful", "disgusted", "surprised", "calm"] as const;
const LANGS = ["Malay", "English", "Chinese", "auto"] as const;
const MAX_CHARS = 9999; // docs: text must be < 10,000 characters

type Json = Record<string, unknown>;
export interface TtsResult { status: number; body: Json }

function clean(v: unknown): string { return typeof v === "string" ? v : ""; }

/** Short, deterministic babble-like tone so mock mode is audible and differs per voice. Returns an MP3 (32kHz mono 128k). */
function mockMp3(text: string, voiceId: string, speed: number): Uint8Array {
  const sr = 32000;
  const secs = Math.min(30, Math.max(0.8, (text.length * 0.09) / speed));
  const n = Math.floor(secs * sr);
  let h = 0; for (const ch of voiceId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const base = 130 + (h % 140);
  const pcm = new Int16Array(n);
  const syl = Math.floor(0.18 * sr / speed) || 1;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const s = Math.floor(i / syl);
    const code = text.charCodeAt(s % Math.max(1, text.length)) || 65;
    const f = base * (1 + ((code % 7) - 3) * 0.06);
    phase += (2 * Math.PI * f) / sr;
    const pos = (i % syl) / syl;
    const env = Math.sin(Math.PI * pos) ** 0.5 * Math.min(1, i / 800) * Math.min(1, (n - i) / 1600);
    const v = (Math.sin(phase) + 0.4 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase)) * env * 0.22;
    pcm[i] = Math.max(-1, Math.min(1, v)) * 32767;
  }
  const enc = new Mp3Encoder(1, sr, 128);
  const parts: Uint8Array[] = [];
  for (let i = 0; i < n; i += 1152) {
    const b = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (b.length) parts.push(new Uint8Array(b));
  }
  const tail = enc.flush(); if (tail.length) parts.push(new Uint8Array(tail));
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function toBase64(u8: Uint8Array): string { return Buffer.from(u8).toString("base64"); }

export async function synth(input: unknown, headerKey: string, envKey: string, base: string): Promise<TtsResult> {
  const b = (input && typeof input === "object" ? input : {}) as Json;
  const text = clean(b.text);
  const model = clean(b.model) || "speech-2.8-turbo";
  const voiceId = clean(b.voiceId);
  const speed = Number(b.speed ?? 1);
  const emotion = clean(b.emotion);
  const lang = clean(b.languageBoost) || "auto";
  const mock = b.mock === true;

  if (!text.trim()) return { status: 400, body: { error: "text is empty" } };
  if (text.length > MAX_CHARS) return { status: 400, body: { error: `text too long (max ${MAX_CHARS} chars)` } };
  if (!(MODELS as readonly string[]).includes(model)) return { status: 400, body: { error: "unsupported model" } };
  if (!voiceId || voiceId.length > 256) return { status: 400, body: { error: "voiceId required" } };
  if (!(speed >= 0.5 && speed <= 2)) return { status: 400, body: { error: "speed must be 0.5-2" } };
  if (emotion && !(EMOTIONS as readonly string[]).includes(emotion)) return { status: 400, body: { error: "unsupported emotion" } };
  if (!(LANGS as readonly string[]).includes(lang)) return { status: 400, body: { error: "unsupported languageBoost" } };

  if (mock) {
    const audio = mockMp3(text, voiceId, speed);
    return { status: 200, body: { audio: toBase64(audio), format: "mp3", mock: true, usageCharacters: text.length, traceId: "mock" } };
  }

  const key = (headerKey || envKey || "").trim();
  if (!key) return { status: 401, body: { error: "No MiniMax API key. Paste your key in the UI, set MINIMAX_API_KEY on the server, or turn on mock mode." } };

  const payload: Json = {
    model,
    text,
    stream: false,
    output_format: "hex",
    voice_setting: { voice_id: voiceId, speed, vol: 1, pitch: 0, ...(emotion ? { emotion } : {}) },
    audio_setting: { sample_rate: 32000, bitrate: 128000, format: "mp3", channel: 1 },
    ...(lang !== "auto" ? { language_boost: lang } : { language_boost: "auto" }),
  };

  let r: Response;
  try {
    r = await fetch(`${base.replace(/\/$/, "")}/v1/t2a_v2`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return { status: 502, body: { error: "Could not reach MiniMax API" } };
  }
  let j: any;
  try { j = await r.json(); } catch { return { status: 502, body: { error: `MiniMax returned non-JSON (HTTP ${r.status})` } }; }
  const code = j?.base_resp?.status_code;
  if (!r.ok || (typeof code === "number" && code !== 0)) {
    return { status: r.ok ? 400 : r.status, body: { error: `MiniMax error ${code ?? r.status}: ${j?.base_resp?.status_msg ?? "unknown"}`, traceId: j?.trace_id } };
  }
  const hex: unknown = j?.data?.audio;
  if (typeof hex !== "string" || !hex) return { status: 502, body: { error: "MiniMax returned no audio", traceId: j?.trace_id } };
  const audio = Buffer.from(hex, "hex");
  return {
    status: 200,
    body: {
      audio: audio.toString("base64"),
      format: "mp3",
      mock: false,
      usageCharacters: j?.extra_info?.usage_characters ?? null,
      audioLengthMs: j?.extra_info?.audio_length ?? null,
      traceId: j?.trace_id ?? null,
    },
  };
}

interface Req { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown }
interface Res { status(code: number): Res; setHeader(k: string, v: string): unknown; json(obj: unknown): void }

export default async function handler(req: Req, res: Res) {
  res.setHeader("Cache-Control", "no-store");
  const envKey = process.env.MINIMAX_API_KEY || "";
  if (req.method === "GET") return res.status(200).json({ serverKey: Boolean(envKey) });
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const hk = req.headers["x-minimax-key"];
  const headerKey = Array.isArray(hk) ? hk[0] ?? "" : hk ?? "";
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = undefined; } }
  const out = await synth(body, headerKey, envKey, process.env.MINIMAX_API_BASE || "https://api.minimax.io");
  return res.status(out.status).json(out.body);
}
