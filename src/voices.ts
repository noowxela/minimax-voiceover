// Voice IDs from MiniMax "System Voice ID List" (https://platform.minimax.io/docs/faq/system-voice-id).
// Preserve case and internal spaces exactly. Custom/cloned voice IDs can be typed in the UI.
export type Lang = "Malay" | "English" | "Chinese";
export interface Voice { id: string; label: string; lang: Lang }

export const VOICES: Voice[] = [
  { id: "Malay_male_1_v1", label: "Malay male (seasoned)", lang: "Malay" },
  { id: "Malay_female_1_v1", label: "Malay female (expressive)", lang: "Malay" },
  { id: "Malay_female_2_v1", label: "Malay female (relaxed)", lang: "Malay" },
  { id: "English_expressive_narrator", label: "Narrator, male (UK)", lang: "English" },
  { id: "English_radiant_girl", label: "Radiant girl (US)", lang: "English" },
  { id: "English_magnetic_voiced_man", label: "Magnetic man, ads (US)", lang: "English" },
  { id: "English_compelling_lady1", label: "Compelling lady (UK)", lang: "English" },
  { id: "English_Aussie_Bloke", label: "Aussie bloke (AU)", lang: "English" },
  { id: "English_captivating_female1", label: "Captivating female, news (US)", lang: "English" },
  { id: "English_Upbeat_Woman", label: "Upbeat woman (US)", lang: "English" },
  { id: "English_Trustworth_Man", label: "Trustworthy man", lang: "English" },
  { id: "English_CalmWoman", label: "Calm woman", lang: "English" },
  { id: "English_Graceful_Lady", label: "Graceful lady", lang: "English" },
  { id: "Chinese (Mandarin)_Reliable_Executive", label: "沉稳高管 male", lang: "Chinese" },
  { id: "Chinese (Mandarin)_News_Anchor", label: "新闻主播 female", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Warm_Bestie", label: "温暖闺蜜 female", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Sweet_Lady", label: "甜美女声 female", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Male_Announcer", label: "男播音员 male", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Radio_Host", label: "电台男主播 male", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Gentleman", label: "绅士 male", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Warm_Girl", label: "温柔女孩 female", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Gentle_Youth", label: "温和青年 male", lang: "Chinese" },
  { id: "Chinese (Mandarin)_Crisp_Girl", label: "清脆女孩 female", lang: "Chinese" },
];

export const LANG_LABEL: Record<Lang, string> = { Malay: "Bahasa Melayu 马来语", English: "English 英语", Chinese: "中文 普通话" };
export const EMOTIONS = ["happy", "sad", "angry", "fearful", "disgusted", "surprised", "calm"] as const;
export const EMOTION_LABEL: Record<string, string> = {
  "": "自动 Auto", happy: "开心 happy", sad: "悲伤 sad", angry: "生气 angry", fearful: "害怕 fearful",
  disgusted: "厌恶 disgusted", surprised: "惊讶 surprised", calm: "平静 calm",
};
export const MODELS = [
  { id: "speech-2.8-turbo", label: "speech-2.8-turbo", perMillion: 60, note: "快、便宜 fast & cheaper" },
  { id: "speech-2.8-hd", label: "speech-2.8-hd", perMillion: 100, note: "音质更好 higher fidelity" },
] as const;
export type ModelId = (typeof MODELS)[number]["id"];
export function voiceLang(id: string): Lang | "auto" { return VOICES.find((v) => v.id === id)?.lang ?? "auto"; }
