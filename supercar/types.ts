export enum WeaponType {
  MACHINE_GUN = 'Machine Gun',
  LASER = 'Laser',
  SPIKES = 'Spikes'
}

export enum CarBrand {
  SPEEDSTER = 'Speedster',
  TANK = 'Tank',
  FUTURE = 'Future',
  RETRO = 'Retro'
}

export interface CarConfig {
  bodyColor: string;
  brand: CarBrand;
  weapon: WeaponType;
  wheelSize: number; // 10 to 30
  wheelColor: string;
  hoodLength: number; // 10 to 50
  windshieldColor: string;
  roofHeight: number; // 5 to 20
}

export interface GameState {
  score: number;
  isGameOver: boolean;
  deathScreenshot?: string; // Base64
}

export type AppMode = 'CREATOR' | 'GAME' | 'DEATH_SCREEN';
