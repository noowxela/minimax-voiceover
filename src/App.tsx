import { useEffect, useMemo, useRef, useState } from "react";
import { EMOTIONS, EMOTION_LABEL, LANG_LABEL, MODELS, VOICES, voiceLang, type Lang, type ModelId } from "./voices";
import { b64ToBytes, concatMp3, mp3Url } from "./audio";

interface Speaker { id: string; name: string; voiceId: string; speed: number; emotion: string }
interface Line { id: string; speakerId: string; text: string }
interface Result { sig: string; bytes: Uint8Array; url: string; mock: boolean; usage: number | null }
type Status = { state: "idle" | "busy" | "ok" | "error"; msg?: string };

const uid = () => Math.random().toString(36).slice(2, 9);
const LS = "mmvo.v1";

const defaultSpeakers: Speaker[] = [
  { id: "s1", name: "Aisyah", voiceId: "Malay_female_1_v1", speed: 1, emotion: "" },
  { id: "s2", name: "Daniel", voiceId: "English_magnetic_voiced_man", speed: 1, emotion: "" },
  { id: "s3", name: "小美", voiceId: "Chinese (Mandarin)_Warm_Bestie", speed: 1, emotion: "" },
];
const defaultLines: Line[] = [
  { id: uid(), speakerId: "s1", text: "Selamat datang ke Kopi Kampung! Kopi panas dan roti bakar, hanya RM6 sahaja." },
  { id: uid(), speakerId: "s2", text: "Welcome to Kopi Kampung! Fresh coffee and toast, only six ringgit." },
  { id: uid(), speakerId: "s3", text: "欢迎光临 Kopi Kampung！现磨咖啡加烤面包，只要六令吉。" },
];

function load() {
  try { return JSON.parse(localStorage.getItem(LS) || "null"); } catch { return null; }
}

export default function App() {
  const saved = useMemo(load, []);
  const [speakers, setSpeakers] = useState<Speaker[]>(saved?.speakers ?? defaultSpeakers);
  const [lines, setLines] = useState<Line[]>(saved?.lines ?? defaultLines);
  const [model, setModel] = useState<ModelId>(saved?.model ?? "speech-2.8-turbo");
  const [gapMs, setGapMs] = useState<number>(saved?.gapMs ?? 400);
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem("mmvo.key") || "");
  const [showKey, setShowKey] = useState(false);
  const [serverKey, setServerKey] = useState<boolean | null>(null);
  const [mock, setMock] = useState<boolean>(saved?.mock ?? true);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [combined, setCombined] = useState<{ url: string; bytes: number; mock: boolean } | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const resultsRef = useRef(results); resultsRef.current = results;

  useEffect(() => {
    fetch("/api/tts").then((r) => r.json()).then((j) => {
      setServerKey(Boolean(j.serverKey));
    }).catch(() => setServerKey(false));
  }, []);
  useEffect(() => {
    localStorage.setItem(LS, JSON.stringify({ speakers, lines, model, gapMs, mock }));
  }, [speakers, lines, model, gapMs, mock]);
  useEffect(() => {
    if (apiKey) localStorage.setItem("mmvo.key", apiKey); else localStorage.removeItem("mmvo.key");
  }, [apiKey]);

  const spk = (id: string) => speakers.find((s) => s.id === id) ?? speakers[0];
  const price = MODELS.find((m) => m.id === model)!.perMillion;
  const chars = lines.reduce((a, l) => a + l.text.trim().length, 0);
  const cost = (chars * price) / 1_000_000;
  const hasKey = Boolean(apiKey.trim()) || serverKey === true;
  const effectiveMock = mock;

  const sigOf = (l: Line) => {
    const s = spk(l.speakerId);
    return JSON.stringify([model, s.voiceId, s.speed, s.emotion, l.text.trim(), effectiveMock]);
  };

  async function genLine(l: Line, force = false): Promise<Result | null> {
    const text = l.text.trim();
    if (!text) return null;
    const sig = sigOf(l);
    const cached = resultsRef.current[l.id];
    if (!force && cached && cached.sig === sig) return cached;
    const s = spk(l.speakerId);
    setStatus((st) => ({ ...st, [l.id]: { state: "busy" } }));
    try {
      const lang = voiceLang(s.voiceId);
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(apiKey.trim() && !effectiveMock ? { "x-minimax-key": apiKey.trim() } : {}) },
        body: JSON.stringify({ model, text, voiceId: s.voiceId, speed: s.speed, emotion: s.emotion || undefined, languageBoost: lang, mock: effectiveMock }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      const bytes = b64ToBytes(j.audio);
      const res: Result = { sig, bytes, url: mp3Url(bytes), mock: Boolean(j.mock), usage: j.usageCharacters ?? null };
      setResults((p) => { if (p[l.id]) URL.revokeObjectURL(p[l.id].url); return { ...p, [l.id]: res }; });
      resultsRef.current = { ...resultsRef.current, [l.id]: res };
      setStatus((st) => ({ ...st, [l.id]: { state: "ok" } }));
      return res;
    } catch (e) {
      setStatus((st) => ({ ...st, [l.id]: { state: "error", msg: (e as Error).message } }));
      return null;
    }
  }

  function buildCombined(list: Line[]) {
    const parts: Uint8Array[] = [];
    let anyMock = false;
    for (const l of list) { const r = resultsRef.current[l.id]; if (r && l.text.trim()) { parts.push(r.bytes); anyMock ||= r.mock; } }
    if (!parts.length) return;
    const bytes = concatMp3(parts, gapMs);
    setCombined((c) => { if (c) URL.revokeObjectURL(c.url); return { url: mp3Url(bytes), bytes: bytes.length, mock: anyMock }; });
  }

  async function genAll() {
    setBusyAll(true);
    const todo = lines.filter((l) => l.text.trim());
    const queue = [...todo];
    await Promise.all([0, 1].map(async () => { for (let l = queue.shift(); l; l = queue.shift()) await genLine(l); }));
    buildCombined(lines);
    setBusyAll(false);
  }

  const updLine = (id: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const updSpk = (id: string, patch: Partial<Speaker>) => setSpeakers((ss) => ss.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const addSpeaker = () => setSpeakers((ss) => [...ss, { id: uid(), name: `Speaker ${ss.length + 1}`, voiceId: "English_radiant_girl", speed: 1, emotion: "" }]);
  const delSpeaker = (id: string) => {
    if (speakers.length <= 1) return;
    const rest = speakers.filter((s) => s.id !== id);
    setSpeakers(rest);
    setLines((ls) => ls.map((l) => (l.speakerId === id ? { ...l, speakerId: rest[0].id } : l)));
  };
  const addLine = () => setLines((ls) => [...ls, { id: uid(), speakerId: ls.length ? ls[ls.length - 1].speakerId : speakers[0].id, text: "" }]);
  const delLine = (id: string) => setLines((ls) => ls.filter((l) => l.id !== id));
  const moveLine = (i: number, d: number) => setLines((ls) => { const a = [...ls]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });

  const keyOk = effectiveMock || hasKey;
  const doneCount = lines.filter((l) => l.text.trim() && results[l.id]?.sig === sigOf(l)).length;

  return (
    <div className="wrap">
      <header>
        <h1>🎙️ MY Voiceover <span className="zh">马来西亚多语配音</span></h1>
        <p className="sub">Bahasa Melayu · English · 中文 — 多人对话配音，MiniMax Speech 驱动。Multi-speaker voiceovers for short videos.</p>
      </header>

      <section className="card">
        <h2>设置 Settings</h2>
        <div className="grid2">
          <div>
            <label>模型 Model</label>
            <div className="seg">
              {MODELS.map((m) => (
                <button key={m.id} className={model === m.id ? "on" : ""} onClick={() => setModel(m.id)}>
                  {m.label}<small>${m.perMillion}/M chars · {m.note}</small>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label>模式 Mode</label>
            <label className="check"><input type="checkbox" checked={mock} onChange={(e) => setMock(e.target.checked)} />
              演示模式 Mock mode (免 key，返回示范音 / no key, returns a sample tone)</label>
            <label>MiniMax API Key {serverKey && <span className="pill">server key available 服务器已配置</span>}</label>
            <div className="row">
              <input type={showKey ? "text" : "password"} placeholder="sk-… (BYOK, 仅存本机浏览器 / stored in this browser only)" value={apiKey} onChange={(e) => setApiKey(e.target.value)} autoComplete="off" />
              <button className="ghost" onClick={() => setShowKey((s) => !s)}>{showKey ? "隐藏 Hide" : "显示 Show"}</button>
              {apiKey && <button className="ghost" onClick={() => setApiKey("")}>清除 Clear</button>}
            </div>
            <p className="hint">Key 只会发送到本站 /api/tts 代理，不会写入日志。Sent only to this site's /api/tts proxy.</p>
          </div>
        </div>
        {!mock && !hasKey && <p className="warn">⚠️ 没有 key：请粘贴 key，或打开演示模式。No key: paste one or turn on mock mode.</p>}
      </section>

      <section className="card">
        <h2>角色 Speakers</h2>
        {speakers.map((s) => {
          const known = VOICES.some((v) => v.id === s.voiceId);
          return (
            <div className="spk" key={s.id}>
              <input className="name" value={s.name} onChange={(e) => updSpk(s.id, { name: e.target.value })} aria-label="speaker name" />
              <select value={known ? s.voiceId : "__custom"} onChange={(e) => updSpk(s.id, { voiceId: e.target.value === "__custom" ? "" : e.target.value })}>
                {(["Malay", "English", "Chinese"] as Lang[]).map((lg) => (
                  <optgroup key={lg} label={LANG_LABEL[lg]}>
                    {VOICES.filter((v) => v.lang === lg).map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                  </optgroup>
                ))}
                <option value="__custom">自定义 Custom voice ID…</option>
              </select>
              {!known && <input className="custom" placeholder="voice_id" value={s.voiceId} onChange={(e) => updSpk(s.id, { voiceId: e.target.value })} />}
              <label className="inl">语速 Speed {s.speed.toFixed(2)}
                <input type="range" min={0.5} max={2} step={0.05} value={s.speed} onChange={(e) => updSpk(s.id, { speed: Number(e.target.value) })} />
              </label>
              <select value={s.emotion} onChange={(e) => updSpk(s.id, { emotion: e.target.value })} title="emotion">
                {["", ...EMOTIONS].map((em) => <option key={em} value={em}>{EMOTION_LABEL[em]}</option>)}
              </select>
              <button className="ghost" onClick={() => delSpeaker(s.id)} disabled={speakers.length <= 1} aria-label="remove speaker">✕</button>
            </div>
          );
        })}
        <button className="ghost" onClick={addSpeaker}>＋ 添加角色 Add speaker</button>
      </section>

      <section className="card">
        <h2>脚本 Script</h2>
        <p className="hint">语言由所选声音决定（language_boost）。可用标签 Tags: (laughs) (sighs) (breath)… 停顿 pause: &lt;#0.5#&gt;（2.8 模型）</p>
        {lines.map((l, i) => {
          const r = results[l.id]; const st = status[l.id]; const fresh = r && r.sig === sigOf(l);
          return (
            <div className="line" key={l.id}>
              <div className="lhead">
                <span className="idx">{i + 1}</span>
                <select value={l.speakerId} onChange={(e) => updLine(l.id, { speakerId: e.target.value })}>
                  {speakers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <span className="cnt">{l.text.trim().length} 字符 chars</span>
                <span className="grow" />
                <button className="ghost" onClick={() => moveLine(i, -1)} disabled={i === 0} aria-label="move up">↑</button>
                <button className="ghost" onClick={() => moveLine(i, 1)} disabled={i === lines.length - 1} aria-label="move down">↓</button>
                <button className="ghost" onClick={() => delLine(l.id)} aria-label="delete line">✕</button>
              </div>
              <textarea rows={2} value={l.text} placeholder="输入台词 Type the line…" onChange={(e) => updLine(l.id, { text: e.target.value })} />
              <div className="lfoot">
                <button disabled={!keyOk || !l.text.trim() || st?.state === "busy"} onClick={() => genLine(l, true).then(() => buildCombined(lines))}>
                  {st?.state === "busy" ? "生成中… Generating" : r ? "重新生成 Regenerate" : "生成此句 Generate"}
                </button>
                {r && <audio controls src={r.url} />}
                {r && !fresh && <span className="pill warnpill">已修改 edited</span>}
                {r?.mock && <span className="pill">mock</span>}
                {r?.usage != null && !r.mock && <span className="hint">用量 usage {r.usage}</span>}
                {st?.state === "error" && <span className="err">❌ {st.msg}</span>}
              </div>
            </div>
          );
        })}
        <button className="ghost" onClick={addLine}>＋ 添加台词 Add line</button>
      </section>

      <section className="card sticky">
        <div className="grid3">
          <div>
            <div className="big">${cost < 0.01 && chars > 0 ? cost.toFixed(4) : cost.toFixed(3)}</div>
            <div className="hint">预估费用 Estimated cost (估算 estimate): {chars} chars × ${price}/M ({model}). 实际以 MiniMax 账单为准；中文字符计费方式未核实。Actual billing by MiniMax; per-character counting for CJK not verified.</div>
          </div>
          <div>
            <label>句间停顿 Gap between lines: {gapMs} ms</label>
            <input type="range" min={0} max={2000} step={100} value={gapMs} onChange={(e) => setGapMs(Number(e.target.value))} />
          </div>
          <div className="right">
            <button className="primary" disabled={!keyOk || busyAll || !chars} onClick={genAll}>
              {busyAll ? "生成中… Generating" : `生成全部 Generate all (${doneCount}/${lines.filter((l) => l.text.trim()).length})`}
            </button>
          </div>
        </div>
        {combined && (
          <div className="combined">
            <strong>完整音轨 Full track {combined.mock && <span className="pill">mock</span>}</strong>
            <audio controls src={combined.url} />
            <a className="btn" href={combined.url} download="voiceover.mp3">⬇ 下载 MP3 Download</a>
            <span className="hint">{(combined.bytes / 1024).toFixed(0)} KB</span>
          </div>
        )}
      </section>
      <footer>MVP · 不含视频生成、账号、付费 (见 TODO.md) · No video, accounts or billing yet.</footer>
    </div>
  );
}
