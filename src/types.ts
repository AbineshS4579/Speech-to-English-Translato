export interface TranslationItem {
  id: string;
  timestamp: number;
  spokenText: string;
  translatedText: string;
  detectedLanguage: string;
  languageCode: string;
  grammarNotes: string;
  confidence: number;
  isFavorite: boolean;
}

export interface TranslationResponse {
  detectedLanguage: string;
  languageCode: string;
  englishTranslation: string;
  grammarImprovements: string;
  confidence: number;
}

export type EnglishAccent = "US" | "UK" | "AU";

export interface AppPreferences {
  theme: "light" | "dark";
  accent: EnglishAccent;
  autoSpeak: boolean;
  conversationMode: boolean;
  selectedInputLanguage: string; // "auto" or a specific BCP-47 language tag
}

export interface LanguageOption {
  code: string;       // BCP-47 tag for Speech Recognition (e.g. 'es-ES')
  name: string;       // Human readable name (e.g. 'Spanish')
  nativeName?: string; // e.g. 'Español'
}
