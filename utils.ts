import { CelestialBodyData, BodyType, Vector3, BiomeType } from './types';
import { v4 as uuidv4 } from 'uuid';

export const randomRange = (min: number, max: number) => Math.random() * (max - min) + min;

const generateRandomFlag = (): string => {
  const colors = ['#d32f2f', '#1976d2', '#388e3c', '#fbc02d', '#ffffff', '#000000'];
  const bg = colors[Math.floor(Math.random() * colors.length)];
  const shapeC = colors[Math.floor(Math.random() * colors.length)];
  const shapeType = Math.random();
  
  let shapeSvg = '';
  if (shapeType < 0.33) {
      shapeSvg = `<circle cx="50" cy="30" r="15" fill="${shapeC}" />`;
  } else if (shapeType < 0.66) {
      shapeSvg = `<rect x="25" y="15" width="50" height="30" fill="${shapeC}" />`;
  } else {
      shapeSvg = `<polygon points="50,10 20,50 80,50" fill="${shapeC}" />`;
  }

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="100" height="60" viewBox="0 0 100 60">
    <rect width="100" height="60" fill="${bg}" />
    ${shapeSvg}
  </svg>`;
  
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

export const determineBiome = (temp: number, water: number, isGasGiant: boolean, isRogue: boolean): BiomeType => {
    if (isGasGiant) return 'gas-giant';
    if (isRogue) return 'rogue-ice';
    if (temp > 500) return 'lava';
    if (temp > 350 && water < 0.1) return 'scorched';
    if (temp > 300 && water < 0.2) return 'desert';
    if (temp > 273 && temp < 320 && water > 0.6) return 'ocean';
    if (temp > 280 && temp < 310 && water > 0.3) return 'terran';
    if (temp > 273 && temp < 290 && water > 0.2) return 'forest';
    if (temp > 250 && temp < 273) return 'tundra';
    if (temp < 250) return 'ice';
    return 'barren';
};

export const getBiomeColor = (biome: BiomeType): string => {
    switch (biome) {
        case 'lava': return '#ff3300';
        case 'scorched': return '#552200';
        case 'desert': return '#e6ccb3';
        case 'terran': return '#2d8f38';
        case 'forest': return '#1a4d1a';
        case 'tundra': return '#5c5c3d';
        case 'ice': return '#e6f2ff';
        case 'rogue-ice': return '#111122';
        case 'ocean': return '#0066cc';
        case 'barren': return '#808080';
        case 'gas-giant': return '#d9a300';
        default: return '#ffffff';
    }
};

export const createBody = (
  type: BodyType, 
  position: Vector3, 
  velocity: Vector3 = { x: 0, y: 0, z: 0 },
  options: { isMoon?: boolean, parentId?: string, targetId?: string, isRogue?: boolean, wormholeDestId?: string } = {}
): CelestialBodyData => {
  const id = uuidv4();
  let mass = 1;
  let radius = 1;
  let name = `Body-${id.substring(0, 4)}`;
  
  let starStage = undefined;
  let fuel = undefined;
  let atmosphereDensity = 0;
  let waterLevel = 0;
  let temperature = 0;
  let isHabitable = false;
  let biome: BiomeType = 'barren';
  let flagUrl = undefined;
  let isGasGiant = false;
  let ringSystem = undefined;
  let axialTilt = randomRange(0, Math.PI / 4);
  let isTidallyLocked = false;
  let isRogue = options.isRogue || false;
  let isStable = true;

  if (type === 'sun') {
    mass = randomRange(80, 150);
    radius = randomRange(5, 10);
    name = `Star ${id.substring(0, 4)}`;
    starStage = 'main-sequence';
    fuel = 100;
  } else if (type === 'planet') {
    const isGas = Math.random() < 0.2 && !options.isMoon; 
    isGasGiant = isGas;
    
    if (Math.random() < 0.1) axialTilt = randomRange(Math.PI / 2, Math.PI); 
    if (options.isMoon || Math.random() < 0.15) isTidallyLocked = true;

    if (isGas) {
        mass = randomRange(10, 30);
        radius = randomRange(2.5, 4);
        name = `Gas Giant ${id.substring(0, 4)}`;
        atmosphereDensity = 1;
    } else {
        mass = options.isMoon ? randomRange(0.05, 0.2) : randomRange(0.5, 4);
        radius = options.isMoon ? randomRange(0.2, 0.5) : randomRange(0.8, 2);
        name = options.isMoon ? `Moon ${id.substring(0, 4)}` : (isRogue ? `Rogue ${id.substring(0, 4)}` : `Planet ${id.substring(0, 4)}`);
        atmosphereDensity = Math.random();
        waterLevel = Math.random();
    }
    
    if (Math.random() < (isGas ? 0.6 : 0.2)) {
        ringSystem = {
            innerRadius: radius * 1.4,
            outerRadius: radius * (randomRange(2, 3)),
            color: isGas ? '#d4c4a8' : '#a8c4d4',
            opacity: 0.7,
            rotation: { x: randomRange(-0.5, 0.5), y: 0, z: randomRange(-0.5, 0.5) }
        };
    }

    temperature = isRogue ? 30 : 200; 
    biome = determineBiome(temperature, waterLevel, isGasGiant, isRogue);
    
    if (!isGasGiant && !isRogue) {
        isHabitable = (biome === 'terran' || biome === 'forest' || biome === 'ocean') && atmosphereDensity > 0.3;
    }

  } else if (type === 'blackhole') {
    mass = randomRange(300, 600);
    radius = randomRange(3, 5);
    name = `Singularity ${id.substring(0, 4)}`;
  } else if (type === 'wormhole') {
      mass = 1; // Negligible mass, purely spatial
      radius = 3;
      name = 'Wormhole';
      isStable = Math.random() > 0.3; // 70% stable
  } else if (type === 'asteroid') {
      mass = randomRange(0.01, 0.1);
      radius = randomRange(0.1, 0.3);
      name = `Asteroid`;
      biome = 'barren';
  } else if (type === 'rocket') {
      mass = 0.01;
      radius = 0.15;
      name = 'Colony Ship';
      biome = 'barren';
  }

  if (Math.random() > 0.5 && type === 'planet' && !isGasGiant && !options.isMoon && !isRogue) {
      flagUrl = generateRandomFlag();
  }
  
  let ownerId = id;
  if (options.parentId) ownerId = options.parentId;

  return {
    id,
    name,
    type,
    position,
    velocity,
    mass,
    radius,
    color: '#ffffff',
    age: 0,
    starStage: starStage as any,
    fuel,
    isHabitable,
    atmosphereDensity,
    waterLevel,
    temperature,
    biome,
    isGasGiant,
    isRogue,
    isTidallyLocked,
    axialTilt,
    ringSystem,
    wormholeDestId: options.wormholeDestId,
    isStable,
    ownerId,
    conquestProgress: 0,
    targetId: options.targetId,
    flagUrl,
    textureSeed: Math.random() * 1000
  };
};

export const generateSolarSystem = (): CelestialBodyData[] => {
  const bodies: CelestialBodyData[] = [];
  const sun = createBody('sun', { x: 0, y: 0, z: 0 });
  bodies.push(sun);

  const planetCount = Math.floor(randomRange(4, 10));
  for (let i = 0; i < planetCount; i++) {
    const distance = randomRange(30, 120);
    const angle = randomRange(0, Math.PI * 2);
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    
    const vMag = Math.sqrt(0.5 * sun.mass / distance); 
    const vx = Math.sin(angle) * vMag;
    const vz = -Math.cos(angle) * vMag;

    const planet = createBody('planet', { x, y: 0, z }, { x: vx, y: 0, z: vz });
    
    const temp = 27000 / Math.sqrt(distance);
    planet.temperature = temp;
    planet.biome = determineBiome(temp, planet.waterLevel, !!planet.isGasGiant, false);
    if(!planet.isGasGiant) {
        planet.isHabitable = (planet.biome === 'terran' || planet.biome === 'ocean' || planet.biome === 'forest') && planet.atmosphereDensity > 0.3;
    }

    bodies.push(planet);
  }
  return bodies;
};