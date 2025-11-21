import React, { useState } from 'react';
import { CarCreator } from './components/CarCreator';
import { GameCanvas } from './components/GameCanvas';
import { DeathScreen } from './components/DeathScreen';
import { CarConfig, AppMode } from './types';

export default function App() {
  const [mode, setMode] = useState<AppMode>('CREATOR');
  const [carConfig, setCarConfig] = useState<CarConfig | null>(null);
  const [finalScore, setFinalScore] = useState(0);
  const [deathScreenshot, setDeathScreenshot] = useState('');

  const startGame = (config: CarConfig) => {
    setCarConfig(config);
    setMode('GAME');
  };

  const handleGameOver = (score: number, screenshot: string) => {
    setFinalScore(score);
    setDeathScreenshot(screenshot);
    setMode('DEATH_SCREEN');
  };

  const handleRestart = () => {
    setMode('CREATOR');
    setCarConfig(null);
    setDeathScreenshot('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-pink-500 selection:text-white">
      <div className="container mx-auto py-8">
        {mode === 'CREATOR' && (
          <CarCreator onStartGame={startGame} />
        )}

        {mode === 'GAME' && carConfig && (
          <div className="flex justify-center">
            <GameCanvas carConfig={carConfig} onGameOver={handleGameOver} />
          </div>
        )}

        {mode === 'DEATH_SCREEN' && (
          <DeathScreen 
            score={finalScore} 
            screenshot={deathScreenshot} 
            onRestart={handleRestart} 
          />
        )}
      </div>

      {/* Footer/Legal for API usage context */}
      <footer className="fixed bottom-2 right-4 text-[10px] text-slate-600 pointer-events-none">
        Powered by Google Gemini 2.5 Flash & Veo 3.1
      </footer>
    </div>
  );
}
