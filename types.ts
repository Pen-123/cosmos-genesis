export type BodyType = 'sun' | 'planet' | 'blackhole' | 'asteroid' | 'rocket' | 'wormhole';
export type StarStage = 'nebula' | 'main-sequence' | 'red-giant' | 'supernova' | 'white-dwarf' | 'neutron-star' | 'black-hole';
export type BiomeType = 'lava' | 'desert' | 'terran' | 'forest' | 'tundra' | 'ice' | 'ocean' | 'barren' | 'gas-giant' | 'rogue-ice' | 'scorched';

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export type ShockwaveType = 'standard' | 'supernova' | 'kilonova' | 'implosion';

export interface CelestialBodyData {
  id: string;
  name: string;
  type: BodyType;
  position: Vector3;
  velocity: Vector3;
  mass: number;
  radius: number;
  color: string;
  age: number; // Time alive
  
  // Star Specific
  starStage?: StarStage;
  fuel?: number; // 0-100

  // Planet Specific
  isHabitable: boolean;
  atmosphereDensity: number; // 0-1
  waterLevel: number; // 0-1
  temperature: number; // Kelvin
  biome: BiomeType;
  lifeForm?: string; // "Microbial", "Complex", "Civilization"
  
  // Advanced Planet Features
  isGasGiant?: boolean;
  isRogue?: boolean;
  isTidallyLocked?: boolean;
  axialTilt: number; // Radians
  ringSystem?: {
    innerRadius: number;
    outerRadius: number;
    color: string;
    opacity: number;
    rotation: { x: number, y: number, z: number };
  };

  // Wormhole Specific
  wormholeDestId?: string; // ID of the paired wormhole
  isStable?: boolean;
  
  // Civilization/Game mechanics
  ownerId: string;
  conquestProgress: number;
  targetId?: string; // For rockets
  flagUrl?: string; // Data URI for the flag
  textureSeed: number; // For shader noise
}

export interface GameState {
  bodies: CelestialBodyData[];
  selectedBodyId: string | null;
  draggedType: BodyType | null; 
  isPaused: boolean;
  viewScale: 'system' | 'galaxy';
  isDraggingBody: boolean; // Global state for control lock
}

export const G_CONSTANT = 0.8; // Slightly increased gravity for punchier physics