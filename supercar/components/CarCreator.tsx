import React, { useState } from 'react';
import { CarConfig, CarBrand, WeaponType } from '../types';
import { generateRandomCarConfig } from '../services/geminiService';
import { Loader2, Sparkles, Play, Shuffle } from 'lucide-react';

interface CarCreatorProps {
  onStartGame: (config: CarConfig) => void;
}

const DEFAULT_CONFIG: CarConfig = {
  bodyColor: '#e11d48',
  brand: CarBrand.SPEEDSTER,
  weapon: WeaponType.MACHINE_GUN,
  wheelSize: 15,
  wheelColor: '#1f2937',
  hoodLength: 25,
  windshieldColor: '#93c5fd',
  roofHeight: 12,
};

export const CarCreator: React.FC<CarCreatorProps> = ({ onStartGame }) => {
  const [config, setConfig] = useState<CarConfig>(DEFAULT_CONFIG);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRandomize = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const randomConfig = await generateRandomCarConfig();
      setConfig(randomConfig);
    } catch (err) {
      console.error(err);
      setError("Failed to generate car using Gemini. Try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Simple preview renderer using SVG
  const renderCarPreview = () => {
    const { bodyColor, wheelSize, wheelColor, hoodLength, windshieldColor, roofHeight, brand, weapon } = config;
    
    // Base dimensions for preview
    const scale = 3;
    const w = 60 * scale;
    const h = 30 * scale;
    
    // Dynamic style adjustments based on Brand
    let borderRadius = '4px';
    if (brand === CarBrand.TANK) borderRadius = '0px';
    if (brand === CarBrand.FUTURE) borderRadius = '20px 4px 4px 0';

    return (
      <div className="relative w-full h-64 bg-slate-900 rounded-xl flex items-center justify-center border-2 border-slate-700 overflow-hidden">
        <div className="absolute inset-0 grid grid-cols-[40px_40px] opacity-10 pointer-events-none">
            {/* Grid Background */}
        </div>
        
        {/* Car SVG Container */}
        <svg width={300} height={200} viewBox="0 0 300 200" className="drop-shadow-2xl">
            {/* Group centered */}
            <g transform="translate(50, 80)">
                
                {/* Weapon Rendering - Top/Back Mount */}
                {weapon === WeaponType.MACHINE_GUN && (
                    <g transform={`translate(${hoodLength * scale + 15}, ${-roofHeight * scale - 15})`}>
                        <rect x="0" y="0" width="60" height="18" fill="#334155" />
                        <rect x="40" y="4" width="70" height="10" fill="#64748b" />
                    </g>
                )}
                {weapon === WeaponType.LASER && (
                    <g transform={`translate(${hoodLength * scale + 15}, ${-roofHeight * scale - 20})`}>
                        <path d="M0 20 L40 0 L60 20 Z" fill="#334155" />
                        <rect x="50" y="5" width="30" height="10" fill="#f43f5e" className="animate-pulse" />
                    </g>
                )}

                {/* Roof */}
                <rect 
                    x={hoodLength * scale} 
                    y={-roofHeight * scale} 
                    width={w - (hoodLength * scale)} 
                    height={roofHeight * scale} 
                    fill={bodyColor}
                    opacity={0.8} 
                />
                {/* Windshield */}
                <path 
                    d={`M ${(hoodLength * scale) + 5} ${(-roofHeight * scale) + 5} L ${w - 5} ${(-roofHeight * scale) + 5} L ${w} 0 L ${hoodLength * scale} 0 Z`} 
                    fill={windshieldColor}
                />
                
                {/* Body */}
                <rect 
                    x={0} 
                    y={0} 
                    width={w} 
                    height={h} 
                    fill={bodyColor} 
                    rx={brand === CarBrand.TANK ? 0 : 10}
                />
                
                {/* Decor based on Brand */}
                {brand === CarBrand.FUTURE && (
                   <rect x={0} y={h/2} width={w} height={5} fill="#00ffcc" className="animate-pulse" />
                )}
                
                {/* Wheels */}
                <circle cx={w * 0.2} cy={h} r={wheelSize} fill={wheelColor} stroke="#111" strokeWidth="3" />
                <circle cx={w * 0.8} cy={h} r={wheelSize} fill={wheelColor} stroke="#111" strokeWidth="3" />

                {/* Weapon - Front Mount (Spikes) */}
                {weapon === WeaponType.SPIKES && (
                    <g transform={`translate(${w}, 10)`}>
                        <path d="M0 0 L40 25 L0 50 Z" fill="#94a3b8" />
                        <path d="M0 -20 L30 -5 L0 10 Z" fill="#64748b" />
                    </g>
                )}
            </g>
        </svg>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Preview & Main Actions */}
        <div className="space-y-6">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-violet-500">
                TURBO GEN
            </h1>
            {renderCarPreview()}
            
            <div className="flex gap-4">
                <button 
                    onClick={handleRandomize}
                    disabled={isGenerating}
                    className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-indigo-500/25"
                >
                    {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    AI Randomize
                </button>
                <button 
                    onClick={() => onStartGame(config)}
                    className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-emerald-500/25"
                >
                    <Play fill="currentColor" />
                    Start Game
                </button>
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>

        {/* Right: Controls */}
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl space-y-6 max-h-[600px] overflow-y-auto">
            <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2">
                <Shuffle className="w-5 h-5" /> Configuration
            </h2>
            
            <div className="space-y-4">
                {/* Brand */}
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Brand Style</label>
                    <div className="grid grid-cols-2 gap-2">
                        {Object.values(CarBrand).map(b => (
                            <button
                                key={b}
                                onClick={() => setConfig({...config, brand: b})}
                                className={`p-2 rounded-lg text-sm font-semibold transition-all ${config.brand === b ? 'bg-pink-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                            >
                                {b}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Weapon */}
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Mounted Weapon</label>
                    <div className="grid grid-cols-3 gap-2">
                        {Object.values(WeaponType).map(w => (
                            <button
                                key={w}
                                onClick={() => setConfig({...config, weapon: w})}
                                className={`p-2 rounded-lg text-xs font-semibold transition-all ${config.weapon === w ? 'bg-violet-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                            >
                                {w}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Colors */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">Body Color</label>
                        <input 
                            type="color" 
                            value={config.bodyColor} 
                            onChange={(e) => setConfig({...config, bodyColor: e.target.value})}
                            className="w-full h-10 rounded cursor-pointer bg-transparent"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">Glass Color</label>
                        <input 
                            type="color" 
                            value={config.windshieldColor} 
                            onChange={(e) => setConfig({...config, windshieldColor: e.target.value})}
                            className="w-full h-10 rounded cursor-pointer bg-transparent"
                        />
                    </div>
                </div>

                {/* Sliders */}
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Wheel Size: {config.wheelSize}</label>
                    <input 
                        type="range" min="10" max="25" 
                        value={config.wheelSize} 
                        onChange={(e) => setConfig({...config, wheelSize: Number(e.target.value)})}
                        className="w-full accent-pink-500"
                    />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Hood Length: {config.hoodLength}</label>
                    <input 
                        type="range" min="10" max="50" 
                        value={config.hoodLength} 
                        onChange={(e) => setConfig({...config, hoodLength: Number(e.target.value)})}
                        className="w-full accent-pink-500"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Roof Height: {config.roofHeight}</label>
                    <input 
                        type="range" min="5" max="20" 
                        value={config.roofHeight} 
                        onChange={(e) => setConfig({...config, roofHeight: Number(e.target.value)})}
                        className="w-full accent-pink-500"
                    />
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};