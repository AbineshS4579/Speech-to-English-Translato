import { Sun, Moon } from "lucide-react";

interface ThemeToggleProps {
  theme: "light" | "dark";
  onToggle: () => void;
}

export default function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  return (
    <button
      id="theme-toggle-btn"
      onClick={onToggle}
      className="p-2.5 rounded-full border border-gray-200/80 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/60 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all duration-300 shadow-sm flex items-center justify-center text-gray-700 dark:text-zinc-300 hover:scale-105 active:scale-95 no-print cursor-pointer"
      title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
    >
      {theme === "light" ? (
        <Moon className="w-5 h-5 transition-transform duration-300" />
      ) : (
        <Sun className="w-5 h-5 transition-transform duration-300 text-amber-400" />
      )}
    </button>
  );
}
