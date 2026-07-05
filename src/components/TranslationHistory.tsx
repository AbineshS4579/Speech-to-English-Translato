import { 
  Trash2, 
  Search, 
  Star, 
  Download, 
  History, 
  Volume2, 
  Sparkles,
  ExternalLink
} from "lucide-react";
import { useState } from "react";
import { TranslationItem } from "../types";
import { getLanguageFlag } from "./TranslationCard";

interface TranslationHistoryProps {
  history: TranslationItem[];
  onSelect: (item: TranslationItem) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onSpeak: (text: string) => void;
}

export default function TranslationHistory({
  history,
  onSelect,
  onToggleFavorite,
  onDelete,
  onClearAll,
  onSpeak,
}: TranslationHistoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // Filters
  const filteredHistory = history.filter((item) => {
    const matchesSearch = 
      item.spokenText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.translatedText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.detectedLanguage.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (showFavoritesOnly) {
      return matchesSearch && item.isFavorite;
    }
    return matchesSearch;
  });

  const handleDownloadBackup = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(history, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `speech-translations-history-${new Date().toISOString().slice(0,10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      console.error("Failed to download history:", err);
    }
  };

  return (
    <div id="history-container" className="border border-gray-100 dark:border-zinc-800/80 rounded-3xl bg-white/90 dark:bg-zinc-900/90 shadow-lg p-6 space-y-5 no-print">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />
          <h2 className="text-base font-bold text-zinc-950 dark:text-white">
            Translation History
          </h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-semibold font-mono">
            {history.length}
          </span>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleDownloadBackup}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-zinc-950 hover:bg-gray-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-950 transition-all cursor-pointer"
              title="Download History JSON"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={onClearAll}
              className="p-1.5 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 dark:border-red-950/30 dark:hover:bg-red-950/20 transition-all text-xs font-semibold flex items-center gap-1 cursor-pointer"
              title="Clear all history"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Clear All</span>
            </button>
          </div>
        )}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            id="history-search-input"
            type="text"
            placeholder="Search translations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-gray-200/80 bg-zinc-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-800/80 dark:bg-zinc-950/50 dark:focus:bg-zinc-900 dark:text-zinc-200 dark:focus:ring-white/10 transition-all"
          />
        </div>

        <button
          onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
          className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
            showFavoritesOnly
              ? "bg-amber-500/10 border-amber-500/30 text-amber-500"
              : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-950"
          }`}
        >
          <Star className={`w-4 h-4 ${showFavoritesOnly ? "fill-amber-500" : ""}`} />
          <span>Favorites</span>
        </button>
      </div>

      {/* History List */}
      <div className="max-h-80 overflow-y-auto pr-1 space-y-3 scrollbar-thin scrollbar-thumb-zinc-200 dark:scrollbar-thumb-zinc-800">
        {filteredHistory.length === 0 ? (
          <div className="text-center py-10 text-zinc-400 dark:text-zinc-600 border border-dashed border-gray-100 dark:border-zinc-800 rounded-2xl bg-zinc-50/10 dark:bg-zinc-950/10">
            <History className="w-8 h-8 mx-auto mb-2 opacity-40 stroke-[1.5]" />
            <p className="text-sm font-medium">No records found</p>
            <p className="text-xs mt-1 max-w-[200px] mx-auto">
              {searchTerm || showFavoritesOnly 
                ? "Try adjusting your filters or search terms." 
                : "Your translated voice sessions will appear here."}
            </p>
          </div>
        ) : (
          filteredHistory.map((item) => (
            <div
              key={item.id}
              className="group/item border border-gray-100 dark:border-zinc-800/80 rounded-2xl bg-zinc-50/40 dark:bg-zinc-950/20 p-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-300 flex items-start gap-3 relative"
            >
              {/* Language Flag & Mini indicator */}
              <div className="text-xl select-none pt-0.5 shrink-0">
                {getLanguageFlag(item.languageCode)}
              </div>

              {/* Text Fields */}
              <div 
                className="flex-1 min-w-0 cursor-pointer"
                onClick={() => onSelect(item)}
                title="Click to view translation detail"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {item.detectedLanguage}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-medium">
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mb-1">
                  {item.spokenText}
                </p>
                <p className="text-sm font-bold text-zinc-950 dark:text-white truncate flex items-center gap-1.5">
                  <span>{item.translatedText}</span>
                  <ExternalLink className="w-3 h-3 opacity-0 group-hover/item:opacity-40 transition-opacity text-zinc-400" />
                </p>
              </div>

              {/* Action buttons (Right hover state or persistent) */}
              <div className="flex items-center gap-1.5 shrink-0 select-none">
                {/* Instant Speak Button */}
                <button
                  onClick={() => onSpeak(item.translatedText)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-500 dark:hover:text-white dark:hover:bg-zinc-800 transition-all cursor-pointer"
                  title="Speak English Aloud"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>

                {/* Favorite toggle */}
                <button
                  onClick={() => onToggleFavorite(item.id)}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    item.isFavorite
                      ? "text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/20"
                      : "text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:text-zinc-500 dark:hover:bg-zinc-800"
                  }`}
                  title={item.isFavorite ? "Remove from Favorites" : "Add to Favorites"}
                >
                  <Star className={`w-3.5 h-3.5 ${item.isFavorite ? "fill-amber-500" : ""}`} />
                </button>

                {/* Delete button */}
                <button
                  onClick={() => onDelete(item.id)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:text-zinc-500 dark:hover:text-red-400 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                  title="Delete record"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* Keyboard shortcuts helper info */}
      <div className="border-t border-gray-100 dark:border-zinc-800 pt-3 text-[10px] text-zinc-400 dark:text-zinc-500 flex items-center justify-between">
        <span>Keyboard Shortcut: Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-zinc-500 dark:text-zinc-400 border border-gray-200 dark:border-zinc-700">Space</kbd> to record</span>
        <div className="flex items-center gap-1 text-blue-500 dark:text-blue-400">
          <Sparkles className="w-3 h-3" />
          <span>Real-time voice processing</span>
        </div>
      </div>
    </div>
  );
}
