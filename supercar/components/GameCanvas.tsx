import React, { useEffect, useRef, useState } from 'react';
import { CarConfig, WeaponType } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, GRAVITY, FRICTION, MOVE_SPEED, JUMP_FORCE, ENEMY_SPAWN_RATE, PROJECTILE_SPEED } from '../constants';

interface GameCanvasProps {
  carConfig: CarConfig;
  onGameOver: (score: number, screenshot: string) => void;
}

type PlatformType = 'NORMAL' | 'BOUNCY' | 'LAVA';

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  color: string;
  type: PlatformType;
  hasSpikes: boolean;
}

interface Enemy {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  color: string;
  hp: number;
}

interface Projectile {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    active: boolean;
}

// --- Audio System ---
const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
let audioCtx: AudioContext | null = null;

const getAudioContext = () => {
    if (!audioCtx) {
        audioCtx = new AudioContextClass();
    }
    return audioCtx;
};

const playSound = (type: 'JUMP' | 'SHOOT' | 'EXPLOSION' | 'GAMEOVER' | 'HIT' | 'BOUNCE' | 'LEVELUP', variant?: string) => {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'JUMP') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.linearRampToValueAtTime(300, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
    } else if (type === 'BOUNCE') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(600, t + 0.2);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.start(t);
        osc.stop(t + 0.2);
    } else if (type === 'SHOOT') {
        if (variant === WeaponType.LASER) {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(600, t);
            osc.frequency.exponentialRampToValueAtTime(100, t + 0.15);
            gain.gain.setValueAtTime(0.05, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
            osc.start(t);
            osc.stop(t + 0.15);
        } else {
            // Machine Gun
            osc.type = 'square';
            osc.frequency.setValueAtTime(200, t);
            osc.frequency.exponentialRampToValueAtTime(50, t + 0.08);
            gain.gain.setValueAtTime(0.05, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
            osc.start(t);
            osc.stop(t + 0.08);
        }
    } else if (type === 'EXPLOSION') {
        const bufferSize = ctx.sampleRate * 0.3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.value = 800;
        noise.connect(noiseFilter);
        noiseFilter.connect(gain);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        noise.start(t);
    } else if (type === 'GAMEOVER') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.linearRampToValueAtTime(30, t + 1.5);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.linearRampToValueAtTime(0, t + 1.5);
        osc.start(t);
        osc.stop(t + 1.5);
    } else if (type === 'HIT') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.linearRampToValueAtTime(50, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
    } else if (type === 'LEVELUP') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.setValueAtTime(600, t + 0.1);
        osc.frequency.setValueAtTime(1000, t + 0.2);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.5);
        osc.start(t);
        osc.stop(t + 0.5);
    }
};

export const GameCanvas: React.FC<GameCanvasProps> = ({ carConfig, onGameOver }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [health, setHealth] = useState(100);
  const [level, setLevel] = useState(1);
  
  const engineOsc = useRef<OscillatorNode | null>(null);
  const engineGain = useRef<GainNode | null>(null);

  const gameState = useRef({
    player: { x: 100, y: 100, w: 60, h: 30, vx: 0, vy: 0, grounded: false, hp: 100 },
    keys: { left: false, right: false, up: false, space: false },
    enemies: [] as Enemy[],
    platforms: [] as Platform[],
    projectiles: [] as Projectile[],
    frames: 0,
    score: 0,
    distance: 0,
    isOver: false,
    cameraX: 0,
    level: 1
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ctxAudio = getAudioContext();
    
    try {
        const osc = ctxAudio.createOscillator();
        const gain = ctxAudio.createGain();
        const filter = ctxAudio.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.value = 60;
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        gain.gain.value = 0.0; 
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctxAudio.destination);
        osc.start();
        engineOsc.current = osc;
        engineGain.current = gain;
    } catch (e) {
        console.error("Audio init failed", e);
    }

    // Initial Platforms
    gameState.current.platforms = [
        { x: 0, y: 550, w: 1000, h: 50, vx: 0, vy: 0, color: '#334155', type: 'NORMAL', hasSpikes: false },
        { x: 400, y: 400, w: 200, h: 20, vx: 0, vy: 0, color: '#475569', type: 'NORMAL', hasSpikes: false },
    ];

    let animationId: number;

    const handleKeyDown = (e: KeyboardEvent) => {
        if (getAudioContext().state === 'suspended') getAudioContext().resume();
        if (e.key === 'ArrowLeft' || e.key === 'a') gameState.current.keys.left = true;
        if (e.key === 'ArrowRight' || e.key === 'd') gameState.current.keys.right = true;
        if (e.key === 'ArrowUp' || e.key === 'w') gameState.current.keys.up = true;
        if (e.code === 'Space') gameState.current.keys.space = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft' || e.key === 'a') gameState.current.keys.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd') gameState.current.keys.right = false;
        if (e.key === 'ArrowUp' || e.key === 'w') gameState.current.keys.up = false;
        if (e.code === 'Space') gameState.current.keys.space = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const spawnEnemy = () => {
        const camX = gameState.current.cameraX;
        const x = camX + CANVAS_WIDTH + Math.random() * 200;
        const y = Math.random() * 400;
        gameState.current.enemies.push({
            x, y, w: 40, h: 40, vx: -2 - (gameState.current.level * 0.1), vy: 0, color: '#ef4444', hp: 1
        });
    };

    const shoot = () => {
        const p = gameState.current.player;
        const wx = p.x + p.w;
        const wy = p.y; 
        
        if (carConfig.weapon === WeaponType.MACHINE_GUN) {
            gameState.current.projectiles.push({ x: wx, y: wy + 5, vx: PROJECTILE_SPEED, vy: (Math.random() - 0.5) * 2, size: 3, active: true });
            playSound('SHOOT', 'Machine Gun');
        } else if (carConfig.weapon === WeaponType.LASER) {
             gameState.current.projectiles.push({ x: wx, y: wy + 5, vx: PROJECTILE_SPEED * 2, vy: 0, size: 20, active: true });
             playSound('SHOOT', 'Laser');
        }
    };

    const drawCar = (ctx: CanvasRenderingContext2D, x: number, y: number, config: CarConfig) => {
        ctx.save();
        ctx.translate(x, y);

        // Weapon Rendering - BACK (Behind car parts if needed)
        if (config.weapon === WeaponType.MACHINE_GUN) {
            ctx.fillStyle = '#1e293b'; // Dark grey
            ctx.fillRect(config.hoodLength + 5, -config.roofHeight - 5, 20, 6); // Base
            ctx.fillStyle = '#475569'; // Barrel
            ctx.fillRect(config.hoodLength + 20, -config.roofHeight - 4, 25, 4);
        } else if (config.weapon === WeaponType.LASER) {
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(config.hoodLength + 5, -config.roofHeight);
            ctx.lineTo(config.hoodLength + 25, -config.roofHeight - 8);
            ctx.lineTo(config.hoodLength + 30, -config.roofHeight);
            ctx.fill();
            // Glow
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#f43f5e';
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(config.hoodLength + 28, -config.roofHeight - 6, 10, 4);
            ctx.shadowBlur = 0;
        }

        // Body
        ctx.fillStyle = config.bodyColor;
        ctx.fillRect(0, 0, gameState.current.player.w, gameState.current.player.h);
        
        // Roof
        ctx.fillStyle = config.bodyColor;
        ctx.fillRect(config.hoodLength, -config.roofHeight, gameState.current.player.w - config.hoodLength, config.roofHeight);

        // Windshield
        ctx.fillStyle = config.windshieldColor;
        ctx.beginPath();
        ctx.moveTo(config.hoodLength + 2, -config.roofHeight + 2);
        ctx.lineTo(gameState.current.player.w - 2, -config.roofHeight + 2);
        ctx.lineTo(gameState.current.player.w, 0);
        ctx.lineTo(config.hoodLength, 0);
        ctx.fill();

        // Wheels
        ctx.fillStyle = config.wheelColor;
        const r = config.wheelSize;
        const yWheel = gameState.current.player.h;
        ctx.beginPath(); ctx.arc(10, yWheel, r, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(gameState.current.player.w - 10, yWheel, r, 0, Math.PI*2); ctx.fill();

        // Weapon - FRONT (Spikes)
        if (config.weapon === WeaponType.SPIKES) {
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.moveTo(gameState.current.player.w, 5);
            ctx.lineTo(gameState.current.player.w + 15, 15);
            ctx.lineTo(gameState.current.player.w, 25);
            ctx.fill();
            // Extra spikes
             ctx.beginPath();
            ctx.moveTo(gameState.current.player.w, 0);
            ctx.lineTo(gameState.current.player.w + 10, 5);
            ctx.lineTo(gameState.current.player.w, 10);
            ctx.fill();
        }

        ctx.restore();
    };

    const update = () => {
        if (gameState.current.isOver) return;

        const state = gameState.current;
        const player = state.player;

        // --- Input Handling ---
        if (state.keys.left) player.vx -= MOVE_SPEED;
        if (state.keys.right) player.vx += MOVE_SPEED;
        if (state.keys.up && player.grounded) {
            player.vy = JUMP_FORCE;
            player.grounded = false;
            playSound('JUMP');
        }
        if (state.keys.space && state.frames % 10 === 0) {
            shoot();
        }

        // --- Physics ---
        player.vy += GRAVITY;
        player.vx *= FRICTION;
        player.x += player.vx;
        player.y += player.vy;
        state.distance = Math.max(state.distance, player.x);

        // --- Level Management ---
        const newLevel = Math.min(36, Math.floor(state.distance / 3000) + 1);
        if (newLevel > state.level) {
            playSound('LEVELUP');
            state.level = newLevel;
            setLevel(newLevel);
        }
        
        // Win condition
        if (state.level === 36 && state.distance % 3000 > 2500) {
             // End of level 36
             // Could add win screen, for now just keep loop
        }

        // --- Engine Sound ---
        if (engineOsc.current && engineGain.current) {
            const speed = Math.abs(player.vx);
            const targetFreq = 60 + (speed * 10);
            engineOsc.current.frequency.setTargetAtTime(targetFreq, getAudioContext().currentTime, 0.1);
            const targetGain = 0.02 + (Math.min(speed, 10) / 10) * 0.05;
            engineGain.current.gain.setTargetAtTime(targetGain, getAudioContext().currentTime, 0.1);
        }

        // --- Camera ---
        if (player.x > state.cameraX + 200) {
            state.cameraX = player.x - 200;
        }

        // --- Procedural Generation ---
        // Generate ahead
        if (state.platforms[state.platforms.length - 1].x < state.cameraX + CANVAS_WIDTH + 500) {
            const lastPlat = state.platforms[state.platforms.length - 1];
            
            const nextLevel = Math.min(36, Math.floor((lastPlat.x + 300) / 3000) + 1);
            
            // Difficulty scalers
            const gapSize = 100 + Math.random() * (50 + nextLevel * 5);
            const heightVar = (Math.random() - 0.5) * (50 + nextLevel * 5);
            const yPos = Math.max(200, Math.min(500, lastPlat.y + heightVar));
            
            // Platform Types Logic
            let type: PlatformType = 'NORMAL';
            let hasSpikes = false;
            
            const roll = Math.random();
            if (nextLevel > 2 && roll < 0.2) type = 'BOUNCY';
            if (nextLevel > 5 && roll > 0.8) type = 'LAVA'; // Lava platforms? Or pits? Let's do platforms you can't touch
            
            // If Lava type, we make it a hazard platform. 
            // But let's make Lava "Pits" instead mostly. 
            // Let's use the platform "type" to define surface properties.
            
            if (nextLevel > 3 && Math.random() < 0.3) hasSpikes = true;
            if (type === 'LAVA') hasSpikes = false; // No spikes on lava
            
            // Create normal/bouncy/lava platform
            state.platforms.push({
                x: lastPlat.x + lastPlat.w + gapSize,
                y: yPos,
                w: 150 + Math.random() * 200,
                h: 40,
                vx: 0, vy: 0,
                color: type === 'BOUNCY' ? '#d946ef' : (type === 'LAVA' ? '#ef4444' : '#475569'), // Magenta, Red, Slate
                type: type,
                hasSpikes: hasSpikes
            });

            // Bottom Lava Ocean visuals (Just decorative blocks at bottom of screen if gaps exist)
            if (nextLevel >= 1) {
                 state.platforms.push({
                    x: lastPlat.x,
                    y: 580,
                    w: lastPlat.w + gapSize + 200,
                    h: 20,
                    vx: 0, vy: 0,
                    color: 'rgba(239, 68, 68, 0.8)', // Transparent Red
                    type: 'LAVA', // Touching the "ocean" kills you
                    hasSpikes: false
                });
            }
        }
        // Cleanup old platforms
        state.platforms = state.platforms.filter(p => p.x + p.w > state.cameraX - 100);

        // --- Collisions (Player vs Platforms) ---
        player.grounded = false;
        let onPlatform = false;

        state.platforms.forEach(plat => {
            // AABB
            if (player.x < plat.x + plat.w &&
                player.x + player.w > plat.x &&
                player.y < plat.y + plat.h &&
                player.y + player.h > plat.y) {
                
                // Lava Check
                if (plat.type === 'LAVA') {
                    player.hp = 0;
                    playSound('EXPLOSION');
                    return;
                }
                
                // Spikes Check
                if (plat.hasSpikes && player.y + player.h <= plat.y + 15 && player.vy > 0) {
                     // Landed on spikes
                     player.hp -= 2;
                     playSound('HIT');
                     player.vy = -5; // Bounce off spikes
                     return;
                }

                // Landing logic
                if (player.vy > 0 && player.y + player.h - player.vy <= plat.y + 10) {
                    if (plat.type === 'BOUNCY') {
                        player.y = plat.y - player.h;
                        player.vy = -JUMP_FORCE * 1.2;
                        playSound('BOUNCE');
                    } else {
                        player.y = plat.y - player.h;
                        player.vy = 0;
                        player.grounded = true;
                        onPlatform = true;
                    }
                }
                // Ceiling logic
                else if (player.vy < 0 && player.y - player.vy >= plat.y + plat.h) {
                    player.y = plat.y + plat.h;
                    player.vy = 0;
                }
                // Side collisions
                else if (player.vx > 0 && player.x + player.w - player.vx <= plat.x) {
                    player.x = plat.x - player.w;
                    player.vx = 0;
                }
                else if (player.vx < 0 && player.x - player.vx >= plat.x + plat.w) {
                    player.x = plat.x + plat.w;
                    player.vx = 0;
                }
            }
        });
        
        if (player.y > CANVAS_HEIGHT) {
            player.hp = 0;
        }

        // --- Enemies ---
        if (state.frames % Math.max(50, ENEMY_SPAWN_RATE - (state.level * 5)) === 0) spawnEnemy();
        
        state.enemies.forEach(enemy => {
            enemy.x += enemy.vx;
            if (player.x < enemy.x + enemy.w &&
                player.x + player.w > enemy.x &&
                player.y < enemy.y + enemy.h &&
                player.y + player.h > enemy.y) {
                
                if (carConfig.weapon === WeaponType.SPIKES) {
                     enemy.hp = 0;
                     state.score += 10;
                     playSound('EXPLOSION');
                } else {
                    player.hp -= 10;
                    enemy.hp = 0; 
                    playSound('HIT');
                    playSound('EXPLOSION');
                }
            }
        });
        state.enemies = state.enemies.filter(e => e.hp > 0 && e.x > state.cameraX - 100);

        // --- Projectiles ---
        state.projectiles.forEach(proj => {
            proj.x += proj.vx;
            proj.y += proj.vy;
            state.enemies.forEach(enemy => {
                 if (proj.x < enemy.x + enemy.w &&
                    proj.x + proj.size > enemy.x &&
                    proj.y < enemy.y + enemy.h &&
                    proj.y + proj.size > enemy.y) {
                    enemy.hp -= 1;
                    proj.active = false;
                    state.score += 10;
                    playSound('EXPLOSION');
                }
            });
            if (proj.x > state.cameraX + CANVAS_WIDTH) proj.active = false;
        });
        state.projectiles = state.projectiles.filter(p => p.active);

        state.frames++;
        setScore(state.score);
        setHealth(player.hp);

        if (player.hp <= 0) {
            state.isOver = true;
            playSound('GAMEOVER');
            if (engineOsc.current) {
                try { engineOsc.current.stop(); engineOsc.current.disconnect(); } catch(e) {}
            }
            draw(ctx);
            const dataUrl = canvas.toDataURL('image/png');
            onGameOver(state.score, dataUrl);
        }
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
        const state = gameState.current;
        
        // Dynamic Background based on level
        const levelHue = (state.level * 10) % 360;
        ctx.fillStyle = `hsl(${220 + (state.level * 2)}, 50%, 10%)`; 
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        ctx.save();
        ctx.translate(-state.cameraX, 0);

        // Platforms
        state.platforms.forEach(p => {
            if (p.type === 'LAVA') {
                 // Lava glow
                 ctx.shadowBlur = 20;
                 ctx.shadowColor = '#ef4444';
                 ctx.fillStyle = p.color;
                 ctx.fillRect(p.x, p.y, p.w, p.h);
                 ctx.shadowBlur = 0;
                 // Bubbles?
                 if (Math.random() > 0.9) {
                     ctx.fillStyle = '#fca5a5';
                     ctx.fillRect(p.x + Math.random() * p.w, p.y, 4, 4);
                 }
            } else if (p.type === 'BOUNCY') {
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.w, p.h);
                // Bouncy visual indicator
                ctx.fillStyle = '#f0abfc';
                ctx.fillRect(p.x, p.y, p.w, 5);
            } else {
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.w, p.h);
            }

            // Spikes
            if (p.hasSpikes) {
                ctx.fillStyle = '#94a3b8';
                const spikeW = 10;
                const count = Math.floor(p.w / spikeW);
                ctx.beginPath();
                for(let i=0; i<count; i++) {
                    ctx.moveTo(p.x + (i*spikeW), p.y);
                    ctx.lineTo(p.x + (i*spikeW) + 5, p.y - 10);
                    ctx.lineTo(p.x + (i*spikeW) + 10, p.y);
                }
                ctx.fill();
            }
        });

        // Enemies
        state.enemies.forEach(e => {
            ctx.fillStyle = e.color;
            ctx.fillRect(e.x, e.y, e.w, e.h);
            // Angry Eyes
            ctx.fillStyle = 'white';
            ctx.beginPath(); ctx.moveTo(e.x+5, e.y+10); ctx.lineTo(e.x+15, e.y+15); ctx.lineTo(e.x+15, e.y+5); ctx.fill();
            ctx.beginPath(); ctx.moveTo(e.x+25, e.y+15); ctx.lineTo(e.x+35, e.y+10); ctx.lineTo(e.x+25, e.y+5); ctx.fill();
        });

        // Projectiles
        ctx.fillStyle = '#facc15'; 
        state.projectiles.forEach(p => {
            if (carConfig.weapon === WeaponType.LASER) {
                ctx.fillStyle = '#ef4444';
                ctx.shadowColor = '#ef4444';
                ctx.shadowBlur = 10;
                ctx.fillRect(p.x, p.y, p.size * 2, 4); 
                ctx.shadowBlur = 0;
            } else {
                ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill();
            }
        });

        drawCar(ctx, state.player.x, state.player.y, carConfig);

        ctx.restore();
    };

    const renderLoop = () => {
        if (!gameState.current.isOver) {
            update();
            draw(ctx);
            animationId = requestAnimationFrame(renderLoop);
        }
    };

    renderLoop();

    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        cancelAnimationFrame(animationId);
        if (engineOsc.current) {
            try { engineOsc.current.stop(); engineOsc.current.disconnect(); } catch(e) {}
        }
    };
  }, [carConfig, onGameOver]);

  return (
    <div className="relative rounded-xl overflow-hidden border-4 border-slate-700 shadow-2xl">
      <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="block" />
      
      {/* HUD */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
        <div className="flex gap-2">
            <div className="bg-slate-900/80 px-4 py-2 rounded-lg text-white border border-slate-600">
                <span className="text-xs uppercase tracking-wider text-slate-400">Score</span>
                <div className="text-2xl font-bold font-mono">{score}</div>
            </div>
            <div className="bg-slate-900/80 px-4 py-2 rounded-lg text-white border border-slate-600">
                <span className="text-xs uppercase tracking-wider text-slate-400">Level</span>
                <div className="text-2xl font-bold font-mono text-yellow-400">{level} <span className="text-sm text-slate-500">/ 36</span></div>
            </div>
        </div>
        <div className="bg-slate-900/80 px-4 py-2 rounded-lg text-white border border-slate-600 w-64">
             <span className="text-xs uppercase tracking-wider text-slate-400">Hull Integrity</span>
             <div className="w-full h-4 bg-slate-700 rounded-full mt-1 overflow-hidden">
                <div 
                    className={`h-full transition-all ${health > 50 ? 'bg-green-500' : 'bg-red-500'}`} 
                    style={{width: `${Math.max(0, health)}%`}}
                ></div>
             </div>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 bg-slate-900/50 text-white text-xs p-2 rounded pointer-events-none">
        ARROWS/WASD to Move • SPACE to Fire • Watch for <span className="text-pink-400">Bouncy</span>, <span className="text-red-500">Lava</span> & Spikes!
      </div>
    </div>
  );
};