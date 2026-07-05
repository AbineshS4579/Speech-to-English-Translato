import { Mic, MicOff, RefreshCw } from "lucide-react";
import { motion } from "motion/react";

interface MicrophoneButtonProps {
  isListening: boolean;
  isProcessing: boolean;
  onClick: () => void;
  statusText: string;
}

export default function MicrophoneButton({
  isListening,
  isProcessing,
  onClick,
  statusText,
}: MicrophoneButtonProps) {
  return (
    <div id="mic-container" className="flex flex-col items-center justify-center py-6 no-print">
      <div className="relative flex items-center justify-center">
        {/* Glow rings when listening */}
        {isListening && (
          <>
            <div className="absolute w-36 h-36 rounded-full bg-red-500/10 dark:bg-red-500/15 animate-ping opacity-75" />
            <div className="absolute w-44 h-44 rounded-full bg-red-400/5 dark:bg-red-400/10 animate-pulse-wave" />
          </>
        )}

        {/* Dynamic Waveform rings */}
        <button
          id="primary-mic-trigger"
          onClick={onClick}
          disabled={isProcessing}
          className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center shadow-xl transition-all duration-500 cursor-pointer ${
            isListening
              ? "bg-gradient-to-tr from-red-500 to-rose-600 text-white hover:from-red-600 hover:to-rose-700 shadow-red-500/20"
              : "bg-gradient-to-tr from-zinc-900 to-black text-white hover:from-zinc-800 hover:to-zinc-900 dark:from-white dark:to-zinc-100 dark:text-black dark:hover:from-zinc-100 dark:hover:to-zinc-200 shadow-zinc-500/10"
          } ${isProcessing ? "opacity-90 scale-95" : "hover:scale-105 active:scale-95"}`}
        >
          {isProcessing ? (
            <RefreshCw className="w-10 h-10 animate-spin text-white dark:text-zinc-950" />
          ) : isListening ? (
            <MicOff className="w-10 h-10 animate-pulse" />
          ) : (
            <Mic className="w-10 h-10" />
          )}
        </button>
      </div>

      {/* Visual sound waves during recording */}
      {isListening && (
        <div className="flex gap-1.5 items-center justify-center mt-6 h-5">
          <motion.div 
            animate={{ height: [8, 20, 8] }} 
            transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }} 
            className="w-1 rounded-full bg-red-500" 
          />
          <motion.div 
            animate={{ height: [12, 28, 12] }} 
            transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut", delay: 0.15 }} 
            className="w-1 rounded-full bg-red-400" 
          />
          <motion.div 
            animate={{ height: [6, 16, 6] }} 
            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut", delay: 0.3 }} 
            className="w-1 rounded-full bg-red-500" 
          />
          <motion.div 
            animate={{ height: [14, 32, 14] }} 
            transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut", delay: 0.4 }} 
            className="w-1 rounded-full bg-rose-500" 
          />
          <motion.div 
            animate={{ height: [10, 24, 10] }} 
            transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut", delay: 0.2 }} 
            className="w-1 rounded-full bg-red-400" 
          />
          <motion.div 
            animate={{ height: [6, 14, 6] }} 
            transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut", delay: 0.5 }} 
            className="w-1 rounded-full bg-red-500" 
          />
        </div>
      )}

      {/* Spoken feedback subtitle */}
      <p className={`mt-4 text-sm font-medium tracking-wide transition-all duration-300 ${
        isListening 
          ? "text-red-500 animate-pulse" 
          : isProcessing 
          ? "text-blue-500" 
          : "text-zinc-500 dark:text-zinc-400"
      }`}>
        {statusText}
      </p>
    </div>
  );
}
