import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import * as faceapi from "@vladmandic/face-api";
import { Send, Sparkles, Heart, Brain, Wind, Loader2, Mic, MicOff, Volume2, VolumeX, Globe, Video, VideoOff, X, ScanFace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type Emotion =
  | "joy" | "calm" | "sad" | "anger" | "fear" | "love" | "surprise" | "neutral";

type Msg = {
  role: "user" | "assistant";
  content: string;
  emotion?: Emotion;
  intensity?: number;
  label?: string;
};

const EMOTION_META: Record<Emotion, { emoji: string; color: string; gradient: string }> = {
  joy: { emoji: "✨", color: "bg-emotion-joy", gradient: "from-emotion-joy/40 to-emotion-surprise/30" },
  calm: { emoji: "🌊", color: "bg-emotion-calm", gradient: "from-emotion-calm/40 to-secondary/30" },
  sad: { emoji: "💧", color: "bg-emotion-sad", gradient: "from-emotion-sad/40 to-emotion-fear/30" },
  anger: { emoji: "🔥", color: "bg-emotion-anger", gradient: "from-emotion-anger/40 to-accent/30" },
  fear: { emoji: "🌫️", color: "bg-emotion-fear", gradient: "from-emotion-fear/40 to-emotion-sad/30" },
  love: { emoji: "💗", color: "bg-emotion-love", gradient: "from-emotion-love/40 to-primary/30" },
  surprise: { emoji: "🌟", color: "bg-emotion-surprise", gradient: "from-emotion-surprise/40 to-emotion-joy/30" },
  neutral: { emoji: "🌿", color: "bg-emotion-neutral", gradient: "from-muted to-primary/20" },
};

// Multilingual UI strings + suggestion prompts
const LANGUAGES = [
  { code: "en-US", label: "English", flag: "🇺🇸" },
  { code: "es-ES", label: "Español", flag: "🇪🇸" },
  { code: "fr-FR", label: "Français", flag: "🇫🇷" },
  { code: "de-DE", label: "Deutsch", flag: "🇩🇪" },
  { code: "it-IT", label: "Italiano", flag: "🇮🇹" },
  { code: "pt-BR", label: "Português", flag: "🇧🇷" },
  { code: "hi-IN", label: "हिन्दी", flag: "🇮🇳" },
  { code: "ar-SA", label: "العربية", flag: "🇸🇦" },
  { code: "zh-CN", label: "中文", flag: "🇨🇳" },
  { code: "ja-JP", label: "日本語", flag: "🇯🇵" },
  { code: "ko-KR", label: "한국어", flag: "🇰🇷" },
  { code: "ru-RU", label: "Русский", flag: "🇷🇺" },
];

const STRINGS: Record<string, {
  tagline: string; heroA: string; heroB: string; sub: string; start: string;
  feature1: [string, string]; feature2: [string, string]; feature3: [string, string];
  empty: string; placeholder: string; auraSuffix: string; messages: string;
  disclaimer: string; suggestions: string[];
}> = {
  "en-US": {
    tagline: "Powered by emotion-aware AI",
    heroA: "An AI companion that", heroB: "truly listens.",
    sub: "Lumina detects how you feel in real time, mirrors your aura, speaks back to you, and understands every language.",
    start: "Start chatting",
    feature1: ["Real-time emotion detection", "Senses joy, sadness, fear, calm and more from your words."],
    feature2: ["Voice in & voice out", "Speak naturally and hear empathetic replies in your language."],
    feature3: ["All languages supported", "Talk in any language — Lumina replies in the same one."],
    empty: "How are you feeling right now? Type or tap the mic.",
    placeholder: "Tell Lumina how you feel…",
    auraSuffix: "aura", messages: "messages",
    disclaimer: "Lumina is supportive, not a substitute for professional care.",
    suggestions: [
      "I've been feeling overwhelmed lately…",
      "I had a really great day today!",
      "I can't stop overthinking everything",
      "Help me calm down before a big moment",
    ],
  },
  "es-ES": {
    tagline: "IA con conciencia emocional",
    heroA: "Una IA que", heroB: "realmente escucha.",
    sub: "Lumina detecta cómo te sientes en tiempo real, refleja tu aura, te habla y entiende cualquier idioma.",
    start: "Empezar a chatear",
    feature1: ["Detección emocional en vivo", "Percibe alegría, tristeza, miedo, calma y más."],
    feature2: ["Voz entrante y saliente", "Habla con naturalidad y escucha respuestas empáticas."],
    feature3: ["Todos los idiomas", "Habla en cualquier idioma — Lumina responde igual."],
    empty: "¿Cómo te sientes ahora? Escribe o pulsa el micro.",
    placeholder: "Dile a Lumina cómo te sientes…",
    auraSuffix: "aura", messages: "mensajes",
    disclaimer: "Lumina apoya, pero no reemplaza la atención profesional.",
    suggestions: [
      "Me he sentido abrumado últimamente…",
      "¡He tenido un gran día!",
      "No puedo dejar de darle vueltas a todo",
      "Ayúdame a calmarme antes de un momento importante",
    ],
  },
  "fr-FR": {
    tagline: "IA consciente des émotions",
    heroA: "Une IA qui", heroB: "vous écoute vraiment.",
    sub: "Lumina détecte ce que vous ressentez en temps réel, reflète votre aura, vous parle et comprend toutes les langues.",
    start: "Commencer",
    feature1: ["Détection des émotions en direct", "Joie, tristesse, peur, calme et plus encore."],
    feature2: ["Voix entrante & sortante", "Parlez naturellement, entendez des réponses douces."],
    feature3: ["Toutes les langues", "Parlez dans n'importe quelle langue."],
    empty: "Comment vous sentez-vous ? Écrivez ou appuyez sur le micro.",
    placeholder: "Dites à Lumina comment vous vous sentez…",
    auraSuffix: "aura", messages: "messages",
    disclaimer: "Lumina vous soutient, mais ne remplace pas un professionnel.",
    suggestions: [
      "Je me sens dépassé ces derniers temps…",
      "J'ai passé une super journée !",
      "Je n'arrête pas de tout sur-analyser",
      "Aide-moi à me calmer avant un moment important",
    ],
  },
  "hi-IN": {
    tagline: "भावनाओं को समझने वाला AI",
    heroA: "एक साथी जो", heroB: "सच में सुनता है।",
    sub: "Lumina आपकी भावनाएँ पहचानता है, उन्हें दर्शाता है, बोलकर जवाब देता है और हर भाषा समझता है।",
    start: "बातचीत शुरू करें",
    feature1: ["भावनाओं की पहचान", "खुशी, उदासी, डर, शांति और बहुत कुछ।"],
    feature2: ["आवाज़ इनपुट व आउटपुट", "बोलें और सुनें — आपकी भाषा में।"],
    feature3: ["सभी भाषाएँ", "किसी भी भाषा में बात करें।"],
    empty: "अभी आप कैसा महसूस कर रहे हैं? टाइप करें या माइक दबाएँ।",
    placeholder: "Lumina को बताएँ कि आप कैसा महसूस कर रहे हैं…",
    auraSuffix: "आभा", messages: "संदेश",
    disclaimer: "Lumina सहायक है, पेशेवर देखभाल का विकल्प नहीं।",
    suggestions: [
      "मैं हाल ही में बहुत थका हुआ महसूस कर रहा हूँ…",
      "आज का दिन बहुत अच्छा रहा!",
      "मैं हर चीज़ पर बहुत सोच रहा हूँ",
      "एक बड़े पल से पहले शांत होने में मदद करें",
    ],
  },
};

function t(lang: string) {
  return STRINGS[lang] ?? STRINGS["en-US"];
}

function parseEmotionMeta(raw: string): { meta: Partial<Msg>; clean: string } {
  const m = raw.match(/^\[\[EMO:([^\]]+)\]\]\s*/);
  if (!m) return { meta: {}, clean: raw };
  const parts = m[1].split(";").reduce<Record<string, string>>((acc, p) => {
    const [k, v] = p.split("=");
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});
  return {
    meta: {
      emotion: (parts.emotion as Emotion) || "neutral",
      intensity: parts.intensity ? Number(parts.intensity) : undefined,
      label: parts.label,
    },
    clean: raw.slice(m[0].length),
  };
}

// Map face-api expression names → our Emotion enum
const FACE_EMOTION_MAP: Record<string, Emotion> = {
  happy: "joy",
  sad: "sad",
  angry: "anger",
  fearful: "fear",
  disgusted: "anger",
  surprised: "surprise",
  neutral: "neutral",
};

function topFaceEmotion(expr: faceapi.FaceExpressions): { emotion: Emotion; intensity: number; label: string } | null {
  const entries = Object.entries(expr) as [keyof faceapi.FaceExpressions, number][];
  if (!entries.length) return null;
  const [name, score] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  const emotion = FACE_EMOTION_MAP[name as string] ?? "neutral";
  const label = (name as string).charAt(0).toUpperCase() + (name as string).slice(1);
  return { emotion, intensity: Math.min(1, Math.max(0, score)), label };
}

const Index = () => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState<string>("en-US");
  const [listening, setListening] = useState(false);
  const [speakEnabled, setSpeakEnabled] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatStartRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const lastSpokenRef = useRef<string>("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRecRef = useRef<any>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [liveTranscript, setLiveTranscript] = useState("");

  // Facial emotion detection
  const faceLoopRef = useRef<number | null>(null);
  const faceEmotionRef = useRef<{ emotion: Emotion; intensity: number; label: string } | null>(null);
  const [faceModelReady, setFaceModelReady] = useState(false);
  const [faceEmotion, setFaceEmotion] = useState<{ emotion: Emotion; intensity: number; label: string } | null>(null);

  const L = t(lang);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // ------ Voice recognition (Web Speech API) ------
  const SpeechRecognition: any =
    typeof window !== "undefined"
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : null;
  const sttSupported = !!SpeechRecognition;

  const toggleListen = () => {
    if (!sttSupported) {
      toast({ title: "Voice not supported", description: "Try Chrome, Edge, or Safari for voice input." });
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    let finalText = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const tr = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += tr;
        else interim += tr;
      }
      setInput((finalText + interim).trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      const text = finalText.trim();
      if (text) send(text);
    };
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  // ------ Voice output (SpeechSynthesis) ------
  const speak = (text: string) => {
    if (!speakEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 1;
    u.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang === lang) || voices.find((v) => v.lang.startsWith(lang.split("-")[0]));
    if (match) u.voice = match;
    window.speechSynthesis.speak(u);
  };

  // pre-warm voices list
  useEffect(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  }, []);

  const currentEmotion: Emotion =
    [...messages].reverse().find((m) => m.role === "assistant" && m.emotion)?.emotion ?? "neutral";

  // ------ Video chat (camera + continuous voice + face emotion) ------
  const FACE_MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model";

  const ensureFaceModels = async () => {
    if (faceModelReady) return true;
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(FACE_MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(FACE_MODEL_URL),
      ]);
      setFaceModelReady(true);
      return true;
    } catch (err) {
      console.error("face-api load failed", err);
      toast({ title: "Facial detection unavailable", description: "Couldn't load the on-device model." });
      return false;
    }
  };

  const startFaceLoop = () => {
    if (faceLoopRef.current) return;
    const tick = async () => {
      const v = videoRef.current;
      if (!v || v.readyState < 2 || v.paused || !streamRef.current?.getVideoTracks()[0]?.enabled) {
        faceLoopRef.current = window.setTimeout(tick, 800) as unknown as number;
        return;
      }
      try {
        const det = await faceapi
          .detectSingleFace(v, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
          .withFaceExpressions();
        if (det?.expressions) {
          const top = topFaceEmotion(det.expressions);
          if (top) {
            faceEmotionRef.current = top;
            setFaceEmotion(top);
          }
        }
      } catch (err) {
        // swallow per-frame errors
      }
      faceLoopRef.current = window.setTimeout(tick, 900) as unknown as number;
    };
    tick();
  };

  const stopFaceLoop = () => {
    if (faceLoopRef.current) {
      clearTimeout(faceLoopRef.current);
      faceLoopRef.current = null;
    }
    faceEmotionRef.current = null;
    setFaceEmotion(null);
  };

  const startVideoChat = async () => {
    setVideoOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCamOn(true);
      setMicOn(true);
      startContinuousListening();
      const ok = await ensureFaceModels();
      if (ok) startFaceLoop();
    } catch (err) {
      console.error(err);
      toast({ title: "Camera/Mic blocked", description: "Please allow camera and microphone access." });
      setVideoOpen(false);
    }
  };

  const stopVideoChat = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    try { videoRecRef.current?.stop(); } catch {}
    videoRecRef.current = null;
    window.speechSynthesis?.cancel();
    stopFaceLoop();
    setVideoOpen(false);
    setLiveTranscript("");
  };

  const toggleCam = () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCamOn(track.enabled);
      if (track.enabled) startFaceLoop();
      else stopFaceLoop();
    }
  };
  const toggleMic = () => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setMicOn(track.enabled); }
    if (!micOn) startContinuousListening();
    else { try { videoRecRef.current?.stop(); } catch {} }
  };

  const startContinuousListening = () => {
    if (!SpeechRecognition) {
      toast({ title: "Voice not supported", description: "Try Chrome, Edge, or Safari." });
      return;
    }
    try { videoRecRef.current?.stop(); } catch {}
    const rec = new SpeechRecognition();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    let finalBuf = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const tr = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalBuf = tr.trim();
          setLiveTranscript("");
          if (finalBuf) send(finalBuf);
          finalBuf = "";
        } else interim += tr;
      }
      if (interim) setLiveTranscript(interim);
    };
    rec.onerror = () => {};
    rec.onend = () => {
      // auto-restart while video chat is open and mic enabled
      if (videoRecRef.current === rec && streamRef.current?.getAudioTracks()[0]?.enabled) {
        try { rec.start(); } catch {}
      }
    };
    videoRecRef.current = rec;
    try { rec.start(); } catch {}
  };

  // Cleanup on unmount
  useEffect(() => () => { streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const face = faceEmotionRef.current;
    const userMsg: Msg = {
      role: "user",
      content: text,
      ...(face ? { emotion: face.emotion, intensity: face.intensity, label: face.label } : {}),
    };
    setMessages((p) => [...p, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/emotion-chat`;
      // prepend a hint about preferred language so the model auto-replies in it
      const langHint = {
        role: "system" as const,
        content: `User's preferred reply language code: ${lang}. If their message is in this language or you can't tell, reply in ${lang}.`,
      };
      const faceHint = face
        ? {
            role: "system" as const,
            content: `Facial emotion detected from camera: ${face.label} (mapped: ${face.emotion}, confidence: ${(face.intensity * 100).toFixed(0)}%). Use this as a soft signal alongside the user's words — if it conflicts with the text, gently acknowledge both.`,
          }
        : null;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [
            langHint,
            ...(faceHint ? [faceHint] : []),
            ...[...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) toast({ title: "Slow down a moment", description: "Too many requests — try again shortly." });
        else if (resp.status === 402) toast({ title: "AI credits exhausted", description: "Please add funds in workspace settings." });
        else toast({ title: "Something went wrong", description: "Please try again." });
        setLoading(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let acc = "";
      let done = false;

      setMessages((p) => [...p, { role: "assistant", content: "" }]);

      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buf += decoder.decode(value, { stream: true });

        let idx;
        while ((idx = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line || line.startsWith(":")) continue;
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") { done = true; break; }
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              acc += delta;
              const { meta, clean } = parseEmotionMeta(acc);
              setMessages((p) => {
                const next = [...p];
                next[next.length - 1] = { role: "assistant", content: clean, ...meta };
                return next;
              });
            }
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }

      // Speak the final assistant reply
      const { clean } = parseEmotionMeta(acc);
      if (clean && clean !== lastSpokenRef.current) {
        lastSpokenRef.current = clean;
        speak(clean);
      }
    } catch (err) {
      console.error(err);
      toast({ title: "Connection issue", description: "Couldn't reach Lumina." });
    } finally {
      setLoading(false);
    }
  };

  const auraGradient = EMOTION_META[currentEmotion].gradient;

  const features = useMemo(() => ([
    { icon: Brain, title: L.feature1[0], desc: L.feature1[1] },
    { icon: Mic, title: L.feature2[0], desc: L.feature2[1] },
    { icon: Globe, title: L.feature3[0], desc: L.feature3[1] },
  ]), [L]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Animated aura background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-glow opacity-80" />
        <div className={cn("absolute -top-32 -left-32 h-[28rem] w-[28rem] rounded-full blur-3xl opacity-50 bg-gradient-to-br animate-blob transition-smooth", auraGradient)} />
        <div className={cn("absolute -bottom-40 -right-32 h-[32rem] w-[32rem] rounded-full blur-3xl opacity-40 bg-gradient-to-tr animate-blob transition-smooth", auraGradient)} style={{ animationDelay: "4s" }} />
        <div className="absolute top-1/3 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl opacity-30 bg-aura animate-blob" style={{ animationDelay: "8s" }} />
      </div>

      {/* Header */}
      <header className="container flex items-center justify-between py-6 gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative h-10 w-10 rounded-2xl bg-aura shadow-glow animate-pulse-glow flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight truncate">Lumina</h1>
            <p className="text-xs text-muted-foreground truncate">Empathetic · Multilingual · Voice-ready</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={startVideoChat}
            size="sm"
            className="h-9 rounded-full bg-aura text-primary-foreground shadow-glow hover:opacity-90 transition-smooth gap-1.5"
            title="Start video chat"
          >
            <Video className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Video</span>
          </Button>
          <Select value={lang} onValueChange={setLang}>
            <SelectTrigger className="h-9 rounded-full bg-card/50 border-border/60 text-xs w-[130px]">
              <Globe className="h-3.5 w-3.5 mr-1 opacity-70" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {LANGUAGES.map((l) => (
                <SelectItem key={l.code} value={l.code} className="text-sm">
                  <span className="mr-2">{l.flag}</span>{l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Hero */}
      <section className="container pt-4 pb-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium text-muted-foreground animate-fade-in-up">
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          {L.tagline}
        </div>
        <h2 className="mt-6 text-4xl sm:text-6xl font-bold tracking-tight animate-fade-in-up" style={{ animationDelay: "80ms" }}>
          {L.heroA} <br className="hidden sm:block" />
          <span className="text-gradient">{L.heroB}</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base sm:text-lg text-muted-foreground animate-fade-in-up" style={{ animationDelay: "160ms" }}>
          {L.sub}
        </p>
        <div className="mt-6">
          <Button
            onClick={() => chatStartRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="rounded-full bg-aura text-primary-foreground shadow-glow hover:opacity-90 transition-smooth"
          >
            {L.start}
          </Button>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="glass rounded-2xl p-5 text-left shadow-soft animate-fade-in-up transition-smooth hover:shadow-glow hover:-translate-y-1"
              style={{ animationDelay: `${240 + i * 80}ms` }}
            >
              <div className="h-10 w-10 rounded-xl bg-aura flex items-center justify-center mb-3">
                <f.icon className="h-5 w-5 text-primary-foreground" />
              </div>
              <h3 className="font-semibold text-sm">{f.title}</h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Chat */}
      <section ref={chatStartRef} className="container pb-16">
        <div className="mx-auto max-w-2xl glass rounded-3xl shadow-soft overflow-hidden">
          {/* Aura bar */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-border/50">
            <div className="flex items-center gap-2.5">
              <div className={cn("h-3 w-3 rounded-full animate-pulse-glow", EMOTION_META[currentEmotion].color)} />
              <span className="text-sm font-medium capitalize">
                {EMOTION_META[currentEmotion].emoji} {currentEmotion} {L.auraSuffix}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={() => {
                  setSpeakEnabled((v) => {
                    if (v) window.speechSynthesis?.cancel();
                    return !v;
                  });
                }}
                title={speakEnabled ? "Mute voice" : "Enable voice"}
              >
                {speakEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-60" />}
              </Button>
              <span className="text-xs text-muted-foreground ml-1">{messages.length} {L.messages}</span>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="h-[480px] overflow-y-auto px-4 sm:px-6 py-6 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-10 animate-fade-in-up">
                <div className="text-4xl mb-3 animate-float">🌿</div>
                <p className="text-sm text-muted-foreground mb-5">{L.empty}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md mx-auto">
                  {L.suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-xs text-left rounded-xl border border-border bg-card/50 hover:bg-card transition-smooth px-3 py-2.5 hover:shadow-bubble hover:-translate-y-0.5"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={cn("flex animate-fade-in-up", m.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-bubble transition-smooth",
                    m.role === "user"
                      ? "bg-aura text-primary-foreground rounded-br-sm"
                      : "bg-card border border-border/50 rounded-bl-sm",
                  )}
                >
                  {m.role === "assistant" && m.label && (
                    <div className="flex items-center gap-1.5 mb-2 text-[11px] font-medium text-muted-foreground">
                      <span className={cn("h-2 w-2 rounded-full", EMOTION_META[m.emotion ?? "neutral"].color)} />
                      Detected: {m.label}
                      {typeof m.intensity === "number" && (
                        <span className="opacity-60">· {(m.intensity * 100).toFixed(0)}%</span>
                      )}
                    </div>
                  )}
                  {m.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none prose-p:my-2 prose-p:leading-relaxed prose-invert">
                      <ReactMarkdown>{m.content || "…"}</ReactMarkdown>
                    </div>
                  ) : (
                    <>
                      {m.label && (
                        <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-medium opacity-90">
                          <ScanFace className="h-3 w-3" />
                          Face: {m.label}
                          {typeof m.intensity === "number" && (
                            <span className="opacity-70">· {(m.intensity * 100).toFixed(0)}%</span>
                          )}
                        </div>
                      )}
                      <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>
                    </>
                  )}
                </div>
              </div>
            ))}

            {loading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex justify-start animate-fade-in-up">
                <div className="bg-card border border-border/50 rounded-2xl rounded-bl-sm px-4 py-3 shadow-bubble">
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-2 w-2 rounded-full bg-primary/70 animate-pulse"
                        style={{ animationDelay: `${i * 150}ms` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-border/50 p-3 sm:p-4 bg-card/40">
            <div className="flex items-end gap-2">
              <Button
                onClick={toggleListen}
                size="icon"
                variant={listening ? "default" : "outline"}
                className={cn(
                  "h-11 w-11 rounded-xl shrink-0 transition-smooth",
                  listening && "bg-primary text-primary-foreground shadow-glow animate-pulse",
                )}
                title={listening ? "Stop listening" : "Start voice input"}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </Button>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={L.placeholder}
                rows={1}
                className="min-h-[44px] max-h-32 resize-none rounded-xl bg-background/70 border-border/60 focus-visible:ring-primary"
              />
              <Button
                onClick={() => send()}
                disabled={loading || !input.trim()}
                size="icon"
                className="h-11 w-11 rounded-xl bg-aura text-primary-foreground hover:opacity-90 shadow-glow transition-smooth shrink-0"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground text-center">{L.disclaimer}</p>
          </div>
        </div>
      </section>

      <footer className="container pb-8 text-center text-xs text-muted-foreground">
        Made with <Heart className="inline h-3 w-3 text-emotion-love" /> · Lumina © {new Date().getFullYear()}
      </footer>

      {/* Video Chat Dialog */}
      <Dialog open={videoOpen} onOpenChange={(o) => { if (!o) stopVideoChat(); }}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden bg-card border-border/60">
          <DialogHeader className="px-5 pt-4 pb-2">
            <DialogTitle className="flex items-center gap-2 text-base">
              <span className={cn("h-2.5 w-2.5 rounded-full animate-pulse-glow", EMOTION_META[currentEmotion].color)} />
              Video chat with Lumina
              <span className="text-xs font-normal text-muted-foreground capitalize ml-1">
                · {EMOTION_META[currentEmotion].emoji} {currentEmotion}
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="relative bg-background">
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-30 transition-smooth", auraGradient)} />
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="relative w-full aspect-video object-cover bg-black"
            />
            {!camOn && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                <VideoOff className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
            {/* Live face emotion badge */}
            {camOn && (
              <div className="absolute top-3 right-3 glass rounded-full px-3 py-1.5 text-[11px] flex items-center gap-1.5">
                <ScanFace className="h-3.5 w-3.5" />
                {faceEmotion ? (
                  <>
                    <span className={cn("h-2 w-2 rounded-full", EMOTION_META[faceEmotion.emotion].color)} />
                    <span className="font-medium">{faceEmotion.label}</span>
                    <span className="opacity-70">{(faceEmotion.intensity * 100).toFixed(0)}%</span>
                  </>
                ) : (
                  <span className="opacity-70">{faceModelReady ? "Looking…" : "Loading model…"}</span>
                )}
              </div>
            )}
            {liveTranscript && (
              <div className="absolute bottom-3 left-3 right-3 mx-auto max-w-md glass rounded-xl px-3 py-2 text-xs text-center">
                <span className="opacity-70">You: </span>{liveTranscript}
              </div>
            )}
            {/* Latest assistant reply overlay */}
            {messages[messages.length - 1]?.role === "assistant" && messages[messages.length - 1]?.content && (
              <div className="absolute top-3 left-3 right-3 mx-auto max-w-md glass rounded-xl px-3 py-2 text-xs">
                <span className="opacity-70">Lumina: </span>
                {messages[messages.length - 1].content.slice(0, 180)}
                {messages[messages.length - 1].content.length > 180 ? "…" : ""}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 px-5 py-4 border-t border-border/50 bg-card/60">
            <Button
              onClick={toggleMic}
              size="icon"
              variant={micOn ? "outline" : "default"}
              className="h-11 w-11 rounded-full"
              title={micOn ? "Mute mic" : "Unmute mic"}
            >
              {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </Button>
            <Button
              onClick={toggleCam}
              size="icon"
              variant={camOn ? "outline" : "default"}
              className="h-11 w-11 rounded-full"
              title={camOn ? "Turn camera off" : "Turn camera on"}
            >
              {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
            </Button>
            <Button
              onClick={() => setSpeakEnabled((v) => { if (v) window.speechSynthesis?.cancel(); return !v; })}
              size="icon"
              variant="outline"
              className="h-11 w-11 rounded-full"
              title={speakEnabled ? "Mute Lumina voice" : "Enable voice"}
            >
              {speakEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Button
              onClick={stopVideoChat}
              size="icon"
              variant="destructive"
              className="h-11 w-11 rounded-full"
              title="End call"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <p className="px-5 pb-3 text-[10px] text-muted-foreground text-center">
            Speak naturally — Lumina listens, replies in {LANGUAGES.find((x) => x.code === lang)?.label}, and adapts to your mood.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Index;
