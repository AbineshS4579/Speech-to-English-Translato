import { 
  Copy, 
  Volume2, 
  VolumeX, 
  Printer, 
  Star, 
  Check, 
  Sparkles, 
  Award, 
  Globe 
} from "lucide-react";
import { useState } from "react";
import { TranslationItem } from "../types";

interface TranslationCardProps {
  item: TranslationItem | null;
  onToggleFavorite: (id: string) => void;
  onSpeak: (text: string) => void;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
}

// BCP-47 / languageCode flag lookup helper
export function getLanguageFlag(langCode: string): string {
  const cleanCode = langCode.split("-")[0].toLowerCase();
  const flags: Record<string, string> = {
    es: "🇪🇸",
    fr: "🇫🇷",
    zh: "🇨🇳",
    ja: "🇯🇵",
    de: "🇩🇪",
    it: "🇮🇹",
    pt: "🇵🇹",
    ru: "🇷🇺",
    ar: "🇸🇦",
    hi: "🇮🇳",
    bn: "🇧🇩",
    ko: "🇰🇷",
    tr: "🇹🇷",
    vi: "🇻🇳",
    th: "🇹🇭",
    id: "🇮🇩",
    nl: "🇳🇱",
    pl: "🇵🇱",
    sv: "🇸🇪",
    no: "🇳🇴",
    da: "🇩🇰",
    fi: "🇫🇮",
    he: "🇮🇱",
    el: "🇬🇷",
    uk: "🇺🇦",
    ro: "🇷🇴",
    hu: "🇭🇺",
    cs: "🇨🇿",
    sk: "🇸🇰",
    bg: "🇧🇬",
    hr: "🇭🇷",
    sr: "🇷🇸",
    en: "🇺🇸",
    auto: "🌐"
  };
  return flags[cleanCode] || "🌐";
}

export default function TranslationCard({
  item,
  onToggleFavorite,
  onSpeak,
  isSpeaking,
  onStopSpeaking,
}: TranslationCardProps) {
  const [copied, setCopied] = useState(false);

  if (!item) {
    return (
      <div id="empty-card" className="border border-dashed border-gray-200 dark:border-zinc-800 rounded-3xl p-10 text-center text-zinc-400 dark:text-zinc-600 bg-white/30 dark:bg-zinc-950/20 backdrop-blur-sm no-print">
        <Globe className="w-10 h-10 mx-auto mb-3 opacity-60 stroke-[1.5]" />
        <p className="text-base font-medium">Ready for translation</p>
        <p className="text-xs mt-1 text-zinc-400 max-w-xs mx-auto">
          Choose a spoken language or use Auto-Detect, then trigger the microphone to translate.
        </p>
      </div>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Turn numeric confidence (e.g. 0.95) into a high-fidelity visual description
  const getConfidenceLevel = (score: number) => {
    if (score >= 0.85) return { text: "High Accuracy", color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400" };
    if (score >= 0.65) return { text: "Moderate Accuracy", color: "text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400" };
    return { text: "Approximate", color: "text-rose-600 bg-rose-50 dark:bg-rose-950/30 dark:text-rose-400" };
  };

  const confidenceLevel = getConfidenceLevel(item.confidence);

  return (
    <div 
      id="active-translation-card" 
      className="print-card border border-gray-100 dark:border-zinc-800/80 rounded-3xl bg-white/90 dark:bg-zinc-900/90 shadow-xl overflow-hidden transition-all duration-300 relative group"
    >
      {/* Top Banner with Metadata */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100/80 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2.5">
          <span className="text-xl" aria-hidden="true">
            {getLanguageFlag(item.languageCode)}
          </span>
          <div>
            <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              {item.detectedLanguage}
            </h3>
            <p className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
              Detected Spoken
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          {/* Accuracy Score Indicator */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${confidenceLevel.color}`}>
            <Award className="w-3.5 h-3.5" />
            <span>{confidenceLevel.text} ({(item.confidence * 100).toFixed(0)}%)</span>
          </div>

          {/* Favorite Toggle Button */}
          <button
            onClick={() => onToggleFavorite(item.id)}
            className={`p-2 rounded-full border transition-all duration-300 cursor-pointer ${
              item.isFavorite
                ? "bg-amber-500/10 border-amber-500/30 text-amber-500"
                : "bg-white/50 border-gray-200 text-gray-400 hover:text-amber-500 hover:border-amber-300 dark:bg-zinc-950/50 dark:border-zinc-800 dark:text-zinc-500"
            }`}
            title={item.isFavorite ? "Remove from Favorites" : "Add to Favorites"}
          >
            <Star className={`w-4 h-4 ${item.isFavorite ? "fill-amber-500" : ""}`} />
          </button>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="p-6 space-y-6">
        {/* Source Text Section */}
        <div>
          <span className="inline-block text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2">
            Spoken Original
          </span>
          <p className="text-zinc-700 dark:text-zinc-300 text-lg md:text-xl font-medium leading-relaxed leading-normal select-text">
            {item.spokenText}
          </p>
        </div>

        {/* Arrow / Connector divider */}
        <div className="relative flex items-center justify-center no-print">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-gray-100 dark:border-zinc-800" />
          </div>
          <span className="relative px-3 text-xs font-medium text-zinc-400 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-full tracking-wider uppercase">
            Translated to English
          </span>
        </div>

        {/* Translation Section */}
        <div className="bg-gradient-to-tr from-zinc-50/50 to-white dark:from-zinc-950/30 dark:to-zinc-900/30 p-5 rounded-2xl border border-gray-100/40 dark:border-zinc-800/40">
          <span className="inline-block text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2">
            Fluent English Translation
          </span>
          <p className="text-zinc-900 dark:text-white text-xl md:text-2xl font-bold tracking-tight leading-relaxed select-text">
            {item.translatedText}
          </p>
        </div>

        {/* Grammar and Cultural Insights Section */}
        {item.grammarNotes && (
          <div className="border border-blue-100/80 dark:border-blue-950/30 bg-blue-50/20 dark:bg-blue-950/10 rounded-2xl p-4 flex gap-3 items-start">
            <Sparkles className="w-5 h-5 text-blue-500 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider mb-1">
                AI Grammar Correction & Cultural Context
              </h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed leading-normal select-text">
                {item.grammarNotes}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons Section */}
      <div className="px-6 py-4 bg-zinc-50/30 dark:bg-zinc-900/30 border-t border-gray-100/80 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-3 no-print">
        {/* Playback speaker trigger */}
        <div className="flex items-center gap-2">
          {isSpeaking ? (
            <button
              onClick={onStopSpeaking}
              className="px-4 py-2 rounded-xl bg-red-500 text-white font-medium text-sm flex items-center gap-2 hover:bg-red-600 active:scale-95 transition-all shadow-md shadow-red-500/10 cursor-pointer"
            >
              <VolumeX className="w-4 h-4 animate-bounce" />
              <span>Stop playback</span>
            </button>
          ) : (
            <button
              onClick={() => onSpeak(item.translatedText)}
              className="px-4 py-2 rounded-xl bg-gradient-to-tr from-zinc-900 to-black hover:from-zinc-800 hover:to-zinc-900 dark:from-white dark:to-zinc-100 text-white dark:text-black font-semibold text-sm flex items-center gap-2 active:scale-95 transition-all shadow-md cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Read Aloud</span>
            </button>
          )}
        </div>

        {/* Utilities: Copy and Print PDF */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-950 dark:hover:text-white transition-all cursor-pointer"
            title="Copy Translation"
          >
            {copied ? <Check className="w-4.5 h-4.5 text-emerald-500" /> : <Copy className="w-4.5 h-4.5" />}
          </button>
          <button
            onClick={handlePrint}
            className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-950 dark:hover:text-white transition-all cursor-pointer"
            title="Save as PDF (Print)"
          >
            <Printer className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
