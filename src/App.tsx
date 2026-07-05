import { useState, useEffect, useRef } from "react";
import { 
  Languages, 
  Settings, 
  HelpCircle, 
  Keyboard, 
  Mic, 
  Sparkles, 
  AlertCircle, 
  Volume2, 
  Maximize2, 
  BookOpen, 
  Info,
  Sliders,
  Type as FontIcon,
  Moon,
  Sun
} from "lucide-react";
import { SUPPORTED_LANGUAGES } from "./languages";
import { TranslationItem, AppPreferences, EnglishAccent, TranslationResponse } from "./types";
import ThemeToggle from "./components/ThemeToggle";
import MicrophoneButton from "./components/MicrophoneButton";
import TranslationCard from "./components/TranslationCard";
import TranslationHistory from "./components/TranslationHistory";

export default function App() {
  // --- Core State ---
  const [history, setHistory] = useState<TranslationItem[]>(() => {
    const saved = localStorage.getItem("speech_translation_history");
    return saved ? JSON.parse(saved) : [];
  });

  const [preferences, setPreferences] = useState<AppPreferences>(() => {
    const saved = localStorage.getItem("speech_translation_preferences");
    return saved ? JSON.parse(saved) : {
      theme: "light",
      accent: "US",
      autoSpeak: true,
      conversationMode: false,
      selectedInputLanguage: "auto"
    };
  });

  const [activeItem, setActiveItem] = useState<TranslationItem | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveSubtitle, setLiveSubtitle] = useState("");
  const [statusText, setStatusText] = useState("Tap mic to start translating");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);
  const [keyboardShortcutActive, setKeyboardShortcutActive] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // --- Refs ---
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isListeningRef = useRef(isListening);
  const preferencesRef = useRef(preferences);
  const conversationModeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync refs to avoid stale closures in callbacks
  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  // --- Save State to LocalStorage ---
  useEffect(() => {
    localStorage.setItem("speech_translation_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem("speech_translation_preferences", JSON.stringify(preferences));
  }, [preferences]);

  // --- Theme Sync ---
  useEffect(() => {
    if (preferences.theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [preferences.theme]);

  // --- Check Speech Recognition Support ---
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSpeechSupported(false);
      setErrorMessage("Speech Recognition is not natively supported in this browser. Please try Google Chrome, Microsoft Edge, or Apple Safari.");
    }

    // Trigger pre-loading of speechSynthesis voices
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  // --- Keyboard Shortcuts (Spacebar to Record) ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        const activeEl = document.activeElement;
        const isInputField = activeEl && (
          activeEl.tagName === "INPUT" || 
          activeEl.tagName === "TEXTAREA" || 
          activeEl.getAttribute("contenteditable") === "true"
        );
        if (isInputField) return;

        e.preventDefault();
        setKeyboardShortcutActive(true);
        toggleListening();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setKeyboardShortcutActive(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [preferences.selectedInputLanguage, preferences.conversationMode, isListening]);

  // --- Speech Synthesis Accent TTS Player ---
  const handleSpeak = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // Stop current speech first

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();

    // Map English Accent Preference to voice locales
    const accentRegexes: Record<EnglishAccent, RegExp> = {
      US: /en-US/i,
      UK: /en-GB|en-IE/i,
      AU: /en-AU|en-NZ/i
    };

    const targetRegex = accentRegexes[preferences.accent];
    let selectedVoice = voices.find(voice => targetRegex.test(voice.lang));

    // Fallbacks
    if (!selectedVoice) {
      selectedVoice = voices.find(voice => /en-/i.test(voice.lang));
    }
    if (!selectedVoice) {
      selectedVoice = voices[0];
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    
    utterance.rate = 0.95; // Slightly slower for crisp clear pronunciation
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleStopSpeaking = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  // --- Full-Stack Translation Requester ---
  const handleTranslate = async (textToTranslate: string) => {
    setIsProcessing(true);
    setStatusText("Refining speech translation with AI...");
    setErrorMessage(null);

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: textToTranslate,
          userSelectedLanguage: preferences.selectedInputLanguage
        })
      });

      if (!response.ok) {
        throw new Error("Failed to communicate with translation backend");
      }

      const data: TranslationResponse = await response.json();

      const newItem: TranslationItem = {
        id: Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
        spokenText: textToTranslate,
        translatedText: data.englishTranslation,
        detectedLanguage: data.detectedLanguage,
        languageCode: data.languageCode,
        grammarNotes: data.grammarImprovements,
        confidence: data.confidence,
        isFavorite: false
      };

      setHistory(prev => [newItem, ...prev]);
      setActiveItem(newItem);
      setStatusText("Translated successfully");

      // Auto-play TTS if preference enabled
      if (preferences.autoSpeak) {
        setTimeout(() => {
          handleSpeak(data.englishTranslation);
        }, 150);
      }

      // If continuous conversation mode is enabled, schedule restart
      if (preferences.conversationMode) {
        conversationModeTimeoutRef.current = setTimeout(() => {
          startListening();
        }, 1200);
      }

    } catch (err: any) {
      console.error(err);
      setErrorMessage("Network error or translation service timeout. Please try again.");
      setStatusText("Translation failed");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- Voice Recording State Control ---
  const startListening = async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    handleStopSpeaking();
    setErrorMessage(null);
    setLiveSubtitle("");

    try {
      // Request audio permission proactively to handle errors cleanly
      await navigator.mediaDevices.getUserMedia({ audio: true });

      const recognition = new SpeechRecognition();
      recognition.continuous = false; // Capture phrase by phrase
      recognition.interimResults = true; // For live subtitles feature

      // Configure BCP-47 Speech recognition language code
      if (preferences.selectedInputLanguage !== "auto") {
        recognition.lang = preferences.selectedInputLanguage;
      }

      recognition.onstart = () => {
        setIsListening(true);
        setStatusText("Listening... Speak in any language");
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        // Live subtitles update
        setLiveSubtitle(interimTranscript || finalTranscript);

        if (finalTranscript.trim() !== "") {
          recognition.onresult = null; // Prevent multi-triggers on end
          stopListening();
          handleTranslate(finalTranscript.trim());
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        setIsListening(false);

        if (event.error === "not-allowed") {
          setErrorMessage("Microphone access is blocked. Please unlock microphone permissions in your browser's site settings.");
        } else if (event.error === "no-speech") {
          setStatusText("No speech detected. Tap to try again.");
          // If in continuous mode, we can restart silently
          if (preferencesRef.current.conversationMode) {
            conversationModeTimeoutRef.current = setTimeout(() => {
              startListening();
            }, 1000);
          }
        } else {
          setErrorMessage(`Audio capture error: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();

    } catch (err: any) {
      console.error(err);
      setErrorMessage("Could not access the microphone. Please check your physical connection and permission permissions.");
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    if (conversationModeTimeoutRef.current) {
      clearTimeout(conversationModeTimeoutRef.current);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      // Manually stop and cancel auto-restart
      if (conversationModeTimeoutRef.current) {
        clearTimeout(conversationModeTimeoutRef.current);
      }
      stopListening();
      setStatusText("Recording stopped");
    } else {
      startListening();
    }
  };

  // --- Sub Actions ---
  const handleToggleFavorite = (id: string) => {
    setHistory(prev => prev.map(item => {
      if (item.id === id) {
        const updated = { ...item, isFavorite: !item.isFavorite };
        if (activeItem && activeItem.id === id) {
          setActiveItem(updated);
        }
        return updated;
      }
      return item;
    }));
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
    if (activeItem && activeItem.id === id) {
      setActiveItem(null);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to clear your entire translation history?")) {
      setHistory([]);
      setActiveItem(null);
    }
  };

  const handleSelectHistoryItem = (item: TranslationItem) => {
    setActiveItem(item);
    // Auto speak selected history item if autoSpeak preference is active
    if (preferences.autoSpeak) {
      handleSpeak(item.translatedText);
    }
  };

  // --- Cleanup ---
  useEffect(() => {
    return () => {
      if (conversationModeTimeoutRef.current) {
        clearTimeout(conversationModeTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 font-sans transition-colors duration-500 relative overflow-hidden pb-16 selection:bg-zinc-900 selection:text-white dark:selection:bg-white dark:selection:text-zinc-950">
      
      {/* Dynamic ambient backdrop light spots */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/5 dark:bg-blue-500/10 blur-[120px] pointer-events-none select-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-rose-500/5 dark:bg-rose-500/5 blur-[150px] pointer-events-none select-none" />

      {/* Primary Header */}
      <header className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between border-b border-gray-100 dark:border-zinc-900 relative z-20 no-print">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-zinc-950 to-zinc-800 dark:from-white dark:to-zinc-200 flex items-center justify-center shadow-md">
            <Languages className="w-5.5 h-5.5 text-white dark:text-zinc-950 animate-pulse" />
          </div>
          <div>
            <h1 className="text-base font-bold text-zinc-950 dark:text-white tracking-tight flex items-center gap-1.5">
              AeroTranslate
              <span className="text-[9px] font-mono bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Gemini 3.5
              </span>
            </h1>
            <p className="text-[10px] text-zinc-400 font-medium">Bilingual Speech-to-English AI</p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2">
          {/* Help Button */}
          <button
            onClick={() => setShowHelp(!showHelp)}
            className={`p-2.5 rounded-full border transition-all duration-300 ${
              showHelp 
                ? "bg-zinc-950 border-zinc-950 text-white dark:bg-white dark:border-white dark:text-zinc-950" 
                : "border-gray-200/80 bg-white/60 text-gray-600 hover:bg-gray-100 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
            title="How to use & keyboard shortcuts"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          
          {/* Theme Switcher */}
          <ThemeToggle 
            theme={preferences.theme} 
            onToggle={() => setPreferences(prev => ({ ...prev, theme: prev.theme === "light" ? "dark" : "light" }))} 
          />
        </div>
      </header>

      {/* Main Grid Content */}
      <main className="max-w-7xl mx-auto px-6 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* Left column: Setup, preferences, active recording, mic */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* Support error alerts */}
          {errorMessage && (
            <div className="border border-rose-100 bg-rose-50/50 dark:border-rose-950/30 dark:bg-rose-950/10 rounded-2xl p-4 flex gap-3 items-start animate-in fade-in slide-in-from-top-3 duration-300 no-print">
              <AlertCircle className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider">
                  System Diagnostics
                </h4>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-1 leading-relaxed leading-normal select-text">
                  {errorMessage}
                </p>
              </div>
            </div>
          )}

          {/* Configuration panel (Bento style) */}
          <div className="border border-gray-100 dark:border-zinc-800/80 rounded-3xl bg-white/90 dark:bg-zinc-900/90 shadow-lg p-6 space-y-6 no-print">
            
            {/* Header */}
            <div className="flex items-center gap-2 border-b border-gray-50 dark:border-zinc-800/50 pb-4">
              <Sliders className="w-4.5 h-4.5 text-zinc-500" />
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                Translation Settings
              </h2>
            </div>

            <div className="space-y-5">
              {/* Spoken input language selection */}
              <div>
                <label htmlFor="language-select" className="block text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2">
                  Spoken Language
                </label>
                <div className="relative">
                  <select
                    id="language-select"
                    value={preferences.selectedInputLanguage}
                    onChange={(e) => setPreferences(prev => ({ ...prev, selectedInputLanguage: e.target.value }))}
                    className="w-full pl-4 pr-10 py-3 text-sm font-semibold rounded-xl border border-gray-200 bg-zinc-50/50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-white/10 appearance-none transition-all cursor-pointer"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.name} {lang.nativeName ? `(${lang.nativeName})` : ""}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400" aria-hidden="true">
                    ▼
                  </div>
                </div>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1.5 leading-normal">
                  Locking the language tells your browser's microphone engine exactly what sound patterns to listen for, maximizing accuracy.
                </p>
              </div>

              {/* Target Language (Static display since we translate to English) */}
              <div>
                <span className="block text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2">
                  Output Language
                </span>
                <div className="w-full px-4 py-3 text-sm font-bold rounded-xl border border-gray-100 bg-zinc-100/50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/20 dark:text-zinc-500 flex items-center justify-between">
                  <span>English (Natural, polished)</span>
                  <span>🇺🇸 🇬🇧 🇦🇺</span>
                </div>
              </div>

              {/* English Accent Selector for TTS */}
              <div>
                <span className="block text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2.5">
                  Voice Accent Playback
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["US", "UK", "AU"] as EnglishAccent[]).map((accentOption) => (
                    <button
                      key={accentOption}
                      onClick={() => setPreferences(prev => ({ ...prev, accent: accentOption }))}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        preferences.accent === accentOption
                          ? "bg-zinc-950 border-zinc-950 text-white dark:bg-white dark:border-white dark:text-zinc-950 shadow-md"
                          : "bg-white hover:bg-gray-50 border-gray-200 text-zinc-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-950"
                      }`}
                    >
                      {accentOption === "US" ? "American (US)" : accentOption === "UK" ? "British (UK)" : "Australian"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preference Switches */}
              <div className="space-y-3.5 pt-2 border-t border-gray-50 dark:border-zinc-800/50">
                {/* Auto-Speak Switch */}
                <div className="flex items-center justify-between">
                  <div>
                    <label htmlFor="auto-speak-switch" className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Auto-Read Translations
                    </label>
                    <p className="text-[10px] text-zinc-400">Play speech audio instantly when translated</p>
                  </div>
                  <button
                    id="auto-speak-switch"
                    onClick={() => setPreferences(prev => ({ ...prev, autoSpeak: !prev.autoSpeak }))}
                    className={`w-11 h-6 rounded-full transition-all relative cursor-pointer ${
                      preferences.autoSpeak ? "bg-emerald-500" : "bg-gray-200 dark:bg-zinc-800"
                    }`}
                  >
                    <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-all ${preferences.autoSpeak ? "translate-x-5" : ""}`} />
                  </button>
                </div>

                {/* Conversation mode Switch */}
                <div className="flex items-center justify-between">
                  <div>
                    <label htmlFor="conversation-mode-switch" className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Continuous Conversation Mode
                    </label>
                    <p className="text-[10px] text-zinc-400">Continuous voice listening without clicking</p>
                  </div>
                  <button
                    id="conversation-mode-switch"
                    disabled={!isSpeechSupported}
                    onClick={() => setPreferences(prev => ({ ...prev, conversationMode: !prev.conversationMode }))}
                    className={`w-11 h-6 rounded-full transition-all relative ${
                      !isSpeechSupported ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                    } ${preferences.conversationMode ? "bg-blue-500" : "bg-gray-200 dark:bg-zinc-800"}`}
                  >
                    <span className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-all ${preferences.conversationMode ? "translate-x-5" : ""}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* User manual help card */}
          {showHelp && (
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 rounded-3xl p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-300 no-print">
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-1.5 uppercase tracking-wider">
                <BookOpen className="w-4.5 h-4.5 text-zinc-600" />
                How to Translate
              </h3>
              
              <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <li className="flex gap-2">
                  <span className="text-blue-500 font-bold">1.</span>
                  <span>Select the language you will speak (or use Auto-Detect).</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-500 font-bold">2.</span>
                  <span>Press the <strong>Mic Button</strong> (or press <kbd className="px-1 bg-zinc-100 dark:bg-zinc-800 border rounded">Space</kbd>) to start listening.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-500 font-bold">3.</span>
                  <span>Speak clearly. Once you pause, AeroTranslate auto-detects finality, translates via Gemini AI, and speaks the translation aloud.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-500 font-bold">4.</span>
                  <span>In <strong>Continuous Conversation Mode</strong>, the mic listens on a loop for a hands-free back-and-forth experience.</span>
                </li>
              </ul>

              <div className="border-t border-gray-100 dark:border-zinc-800 pt-3 flex items-center gap-2 text-[10px] text-zinc-400">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>Supports copy, download backup, and direct PDF generation.</span>
              </div>
            </div>
          )}
        </div>

        {/* Right column: Mic stage, active translated result card, history list */}
        <div className="lg:col-span-7 space-y-8 pb-10">
          
          {/* Microphone trigger area */}
          <div className="relative border border-gray-100 dark:border-zinc-800/80 rounded-3xl bg-white/90 dark:bg-zinc-900/90 shadow-lg p-8 flex flex-col items-center justify-center no-print">
            <MicrophoneButton 
              isListening={isListening} 
              isProcessing={isProcessing} 
              onClick={toggleListening} 
              statusText={statusText} 
            />

            {/* Realtime live subtitles bubble */}
            {liveSubtitle && (
              <div className="mt-4 max-w-lg w-full bg-zinc-100/50 dark:bg-zinc-950/50 border border-gray-200/40 dark:border-zinc-800/40 rounded-2xl px-5 py-3.5 text-center transition-all animate-in fade-in duration-300">
                <span className="text-[9px] font-mono font-bold tracking-widest text-zinc-400 dark:text-zinc-500 uppercase block mb-1">
                  Live Subtitles
                </span>
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 italic leading-relaxed select-text">
                  "{liveSubtitle}..."
                </p>
              </div>
            )}
          </div>

          {/* Active translation showcard */}
          <TranslationCard 
            item={activeItem} 
            onToggleFavorite={handleToggleFavorite} 
            onSpeak={handleSpeak} 
            isSpeaking={isSpeaking}
            onStopSpeaking={handleStopSpeaking}
          />

          {/* Translation history lists (Bento element) */}
          <TranslationHistory 
            history={history} 
            onSelect={handleSelectHistoryItem} 
            onToggleFavorite={handleToggleFavorite} 
            onDelete={handleDeleteHistoryItem} 
            onClearAll={handleClearHistory} 
            onSpeak={handleSpeak}
          />
        </div>
      </main>
    </div>
  );
}
