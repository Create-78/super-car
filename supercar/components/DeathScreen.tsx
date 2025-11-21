import React from 'react';
import { RefreshCw, Camera } from 'lucide-react';

interface DeathScreenProps {
  score: number;
  screenshot: string;
  onRestart: () => void;
}

export const DeathScreen: React.FC<DeathScreenProps> = ({ score, screenshot, onRestart }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[600px] p-8 text-center space-y-8 animate-in fade-in duration-700">
      <h1 className="text-6xl font-black text-red-600 tracking-tighter drop-shadow-lg">
        TOTALED
      </h1>
      
      <div className="text-2xl text-slate-300 font-mono">
        FINAL SCORE: <span className="text-white font-bold">{score}</span>
      </div>

      <div className="relative w-full max-w-2xl aspect-video bg-black rounded-xl overflow-hidden border-2 border-slate-700 shadow-2xl group">
        <img 
            src={screenshot} 
            alt="Death Screenshot" 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
        />
        <div className="absolute bottom-4 right-4 bg-black/50 px-3 py-1 rounded text-xs text-white flex items-center gap-1">
            <Camera className="w-3 h-3" /> Crash Camera
        </div>
      </div>

      <button 
        onClick={onRestart}
        className="px-8 py-4 bg-white text-black hover:bg-slate-200 rounded-full font-bold text-lg flex items-center gap-2 transition-all hover:scale-105"
      >
        <RefreshCw /> Rebuild Vehicle
      </button>
    </div>
  );
};