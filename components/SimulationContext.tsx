import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { CelestialBodyData, BodyType, G_CONSTANT, BiomeType, ShockwaveType } from '../types';
import { createBody, generateSolarSystem, determineBiome, randomRange } from '../utils';

interface SimulationContextType {
  bodies: CelestialBodyData[];
  draggedType: BodyType | null;
  setDraggedType: (type: BodyType | null) => void;
  spawnBodyAt: (type: BodyType, position: {x: number, y: number, z: number}, velocity?: {x: number, y: number, z: number}) => void;
  createAsteroidBelt: () => void;
  createWormholePair: () => void;
  resetUniverse: () => void;
  loadUniverse: (savedBodies: CelestialBodyData[]) => void;
  updateBodyName: (id: string, name: string) => void;
  selectedBodyId: string | null;
  selectBody: (id: string | null) => void;
  deleteBody: (id: string) => void;
  stepSimulation: (delta: number) => void;
  isPaused: boolean;
  togglePause: () => void;
  inGalaxyView: boolean;
  setInGalaxyView: (val: boolean) => void;
  isDraggingBody: boolean;
  setIsDraggingBody: (val: boolean) => void;
  shockwaves: { position: {x:number, y:number, z:number}, age: number, type: ShockwaveType }[];
}

const SimulationContext = createContext<SimulationContextType | undefined>(undefined);

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) throw new Error('useSimulation must be used within a SimulationProvider');
  return context;
};

export const SimulationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bodies, setBodies] = useState<CelestialBodyData[]>(() => generateSolarSystem());
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null);
  const [draggedType, setDraggedType] = useState<BodyType | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [inGalaxyView, setInGalaxyView] = useState(false);
  const [isDraggingBody, setIsDraggingBody] = useState(false);
  const [shockwaves, setShockwaves] = useState<{ position: {x:number, y:number, z:number}, age: number, type: ShockwaveType }[]>([]);
  
  const bodiesRef = useRef(bodies);
  useEffect(() => { bodiesRef.current = bodies; }, [bodies]);

  const spawnBodyAt = useCallback((type: BodyType, position: {x: number, y: number, z: number}, velocity?: {x: number, y: number, z: number}) => {
      let initVelocity = velocity;
      
      // Auto-Orbit Logic
      if (!initVelocity && type !== 'wormhole') {
          let heaviest: CelestialBodyData | null = null;
          let minDist = Infinity;
          
          bodiesRef.current.forEach(b => {
              if (b.type === 'sun' || b.type === 'blackhole' || b.mass > 50) {
                  const d = Math.sqrt(Math.pow(b.position.x - position.x, 2) + Math.pow(b.position.y - position.y, 2) + Math.pow(b.position.z - position.z, 2));
                  if (d < minDist) {
                      minDist = d;
                      heaviest = b;
                  }
              }
          });

          if (heaviest) {
             const h = heaviest as CelestialBodyData;
             const dx = position.x - h.position.x;
             const dy = position.y - h.position.y;
             const dz = position.z - h.position.z;
             const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
             const vMag = Math.sqrt(G_CONSTANT * h.mass / dist);
             const angle = Math.atan2(dz, dx);
             // Perpendicular velocity for orbit
             initVelocity = {
                 x: Math.sin(angle) * vMag, 
                 y: 0,
                 z: -Math.cos(angle) * vMag
             };
          } else {
              initVelocity = { x: 0, y: 0, z: 0 };
          }
      }

      const newBody = createBody(type, position, initVelocity);
      setBodies(prev => [...prev, newBody]);
      setDraggedType(null); 
  }, []);

  const createAsteroidBelt = useCallback(() => {
      const sun = bodiesRef.current.find(b => b.type === 'sun' || b.type === 'blackhole') || bodiesRef.current[0];
      if (!sun) return;

      const newAsteroids: CelestialBodyData[] = [];
      const count = 40;
      const baseDist = 50 + Math.random() * 20;
      for(let i=0; i<count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const dist = baseDist + randomRange(-5, 5);
          const x = sun.position.x + Math.cos(angle) * dist;
          const z = sun.position.z + Math.sin(angle) * dist;
          const vMag = Math.sqrt(G_CONSTANT * sun.mass / dist);
          const vx = Math.sin(angle) * vMag;
          const vz = -Math.cos(angle) * vMag;
          newAsteroids.push(createBody('asteroid', { x, y: randomRange(-2, 2), z }, { x: vx, y: randomRange(-0.05, 0.05), z: vz }));
      }
      setBodies(prev => [...prev, ...newAsteroids]);
  }, []);

  const createWormholePair = useCallback(() => {
      const pos1 = { x: randomRange(-100, 100), y: randomRange(-20, 20), z: randomRange(-100, 100) };
      const pos2 = { x: randomRange(-100, 100), y: randomRange(-20, 20), z: randomRange(-100, 100) };
      
      const w1 = createBody('wormhole', pos1);
      const w2 = createBody('wormhole', pos2);
      
      w1.wormholeDestId = w2.id;
      w2.wormholeDestId = w1.id;
      w1.name = "Alpha Gate";
      w2.name = "Omega Gate";

      setBodies(prev => [...prev, w1, w2]);
  }, []);

  const resetUniverse = useCallback(() => {
    setBodies(generateSolarSystem());
    setSelectedBodyId(null);
    setShockwaves([]);
  }, []);

  const loadUniverse = useCallback((savedBodies: CelestialBodyData[]) => {
    setBodies(savedBodies);
    setSelectedBodyId(null);
  }, []);

  const updateBodyName = useCallback((id: string, name: string) => {
    setBodies(prev => prev.map(b => b.id === id ? { ...b, name } : b));
  }, []);

  const selectBody = useCallback((id: string | null) => {
    setSelectedBodyId(id);
  }, []);

  const deleteBody = useCallback((id: string) => {
    setBodies(prev => prev.filter(b => b.id !== id));
    if (selectedBodyId === id) setSelectedBodyId(null);
  }, [selectedBodyId]);

  const togglePause = () => setIsPaused(prev => !prev);

  // --- PHYSICS ENGINE ---
  const stepSimulation = useCallback((delta: number) => {
    if (isPaused) return;
    const dt = Math.min(delta, 0.1) * 2;
    let currentBodies = [...bodiesRef.current];
    const bodiesToRemove = new Set<string>();
    const newBodiesToAdd: CelestialBodyData[] = [];

    // Update Shockwaves
    setShockwaves(prev => prev.map(s => ({...s, age: s.age + dt})).filter(s => s.age < 15));

    // Rare Galactic Events
    if (Math.random() < 0.000005) { 
        const intruder = createBody('sun', { x: 500, y: 50, z: 500 }, { x: -2, y: -0.5, z: -2 });
        intruder.name = "Galactic Intruder";
        intruder.mass = 500;
        intruder.radius = 15;
        newBodiesToAdd.push(intruder);
        setShockwaves(prev => [...prev, { position: {x:0, y:0, z:0}, age: 0, type: 'standard' }]);
    }
    
    // N-Body Integration
    for (let i = 0; i < currentBodies.length; i++) {
      let bodyA = currentBodies[i];
      if (bodiesToRemove.has(bodyA.id)) continue;
      
      // Stellar Evolution
      if (bodyA.type === 'sun' && bodyA.fuel !== undefined) {
         bodyA.age += dt * 0.5;
         bodyA.fuel -= dt * 0.05; 
         if (bodyA.fuel < 30 && bodyA.starStage === 'main-sequence') {
             bodyA.starStage = 'red-giant';
             bodyA.radius *= 2; 
             bodyA.mass *= 0.8; 
         } else if (bodyA.fuel <= 0 && bodyA.starStage === 'red-giant') {
             if (bodyA.mass > 80) {
                 bodyA.starStage = 'black-hole';
                 bodyA.type = 'blackhole';
                 bodyA.radius = 4;
                 bodyA.mass = 300;
                 setShockwaves(prev => [...prev, { position: bodyA.position, age: 0, type: 'supernova' }]);
             } else {
                 bodyA.starStage = 'white-dwarf';
                 bodyA.radius = 1;
                 bodyA.mass = 20;
             }
         }
      }

      // Planet Logic (Temperature, Biome, Life)
      if (bodyA.type === 'planet' || bodyA.type === 'rocket') {
          bodyA.age += dt;
          if (bodyA.type === 'planet' && !bodyA.isRogue) {
              let tempReceived = 0;
              currentBodies.forEach(b => {
                  if (b.type === 'sun' || (b.type === 'blackhole' && b.starStage !== 'black-hole')) {
                      const d = Math.sqrt(Math.pow(b.position.x - bodyA.position.x, 2) + Math.pow(b.position.y - bodyA.position.y, 2) + Math.pow(b.position.z - bodyA.position.z, 2));
                      const heatOutput = b.type === 'sun' ? (b.starStage === 'red-giant' ? 40000 : 25000) : 50000;
                      tempReceived += heatOutput / (d * d); 
                  }
              });
              
              const targetTemp = tempReceived > 0 ? tempReceived : 30;
              bodyA.temperature += (targetTemp - bodyA.temperature) * dt * 0.5;
              bodyA.biome = determineBiome(bodyA.temperature, bodyA.waterLevel, !!bodyA.isGasGiant, !!bodyA.isRogue);
              
              if (!bodyA.isGasGiant && !bodyA.isRogue) {
                   bodyA.isHabitable = (bodyA.biome === 'terran' || bodyA.biome === 'forest' || bodyA.biome === 'ocean') && bodyA.atmosphereDensity > 0.3;
                   if (bodyA.isHabitable && bodyA.age > 100 && !bodyA.lifeForm) bodyA.lifeForm = "Civilization";
              }
          }
          // Rocket Logic...
          if (bodyA.type === 'rocket' && bodyA.targetId) {
             const target = currentBodies.find(b => b.id === bodyA.targetId);
             if (target) {
                 const dx = target.position.x - bodyA.position.x;
                 const dy = target.position.y - bodyA.position.y;
                 const dz = target.position.z - bodyA.position.z;
                 const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
                 // Homing
                 bodyA.velocity.x += (dx/dist) * dt * 0.5;
                 bodyA.velocity.y += (dy/dist) * dt * 0.5;
                 bodyA.velocity.z += (dz/dist) * dt * 0.5;
             }
          }
      }

      for (let j = i + 1; j < currentBodies.length; j++) {
        let bodyB = currentBodies[j];
        if (bodiesToRemove.has(bodyA.id) || bodiesToRemove.has(bodyB.id)) continue;

        const dx = bodyB.position.x - bodyA.position.x;
        const dy = bodyB.position.y - bodyA.position.y;
        const dz = bodyB.position.z - bodyA.position.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const dist = Math.sqrt(distSq);
        
        // -- Collision Handling --
        if (dist < (bodyA.radius + bodyB.radius)) {
            
            // 1. Wormhole Teleportation & Singularity Creation
            if (bodyA.type === 'wormhole' || bodyB.type === 'wormhole') {
                 const wh = bodyA.type === 'wormhole' ? bodyA : bodyB;
                 const other = bodyA.type === 'wormhole' ? bodyB : bodyA;
                 
                 // If two wormholes collide -> SINGULARITY
                 if (other.type === 'wormhole') {
                     bodiesToRemove.add(wh.id);
                     bodiesToRemove.add(other.id);
                     const singularity = createBody('blackhole', {
                         x: (wh.position.x + other.position.x)/2,
                         y: (wh.position.y + other.position.y)/2,
                         z: (wh.position.z + other.position.z)/2
                     }, {x:0, y:0, z:0});
                     singularity.name = "Spacetime Rupture";
                     singularity.mass = 5000; // Extremely heavy
                     singularity.radius = 8;
                     newBodiesToAdd.push(singularity);
                     setShockwaves(prev => [...prev, { position: singularity.position, age: 0, type: 'implosion' }]);
                     continue;
                 }

                 // Teleportation Logic
                 if (wh.wormholeDestId) {
                     const dest = currentBodies.find(b => b.id === wh.wormholeDestId);
                     if (dest) {
                         if (!wh.isStable && Math.random() < 0.2) {
                             bodiesToRemove.add(other.id); // Destroyed by unstable wormhole
                             setShockwaves(prev => [...prev, { position: wh.position, age: 0, type: 'standard' }]);
                             continue;
                         }
                         // Teleport
                         other.position.x = dest.position.x + (Math.random() - 0.5) * 5;
                         other.position.y = dest.position.y + (Math.random() - 0.5) * 5;
                         other.position.z = dest.position.z + (Math.random() - 0.5) * 5;
                         other.velocity.x *= 1.5; // Slingshot exit
                         other.velocity.z *= 1.5;
                     }
                 }
                 continue;
            }

            // 2. Sun + Sun = SUPERNOVA
            if (bodyA.type === 'sun' && bodyB.type === 'sun') {
                bodiesToRemove.add(bodyA.id);
                bodiesToRemove.add(bodyB.id);
                
                // Spawn Supernova Remnant
                const totalMass = bodyA.mass + bodyB.mass;
                const pos = { x: (bodyA.position.x + bodyB.position.x)/2, y: (bodyA.position.y + bodyB.position.y)/2, z: (bodyA.position.z + bodyB.position.z)/2 };
                const remnantType = totalMass > 250 ? 'blackhole' : 'sun';
                
                const remnant = createBody(remnantType, pos, {x:0, y:0, z:0});
                if (remnantType === 'blackhole') {
                    remnant.mass = totalMass * 0.8;
                    remnant.radius = 5;
                    remnant.name = "Nova Remnant BH";
                } else {
                    remnant.starStage = 'neutron-star';
                    remnant.mass = totalMass * 0.5;
                    remnant.radius = 2;
                    remnant.name = "Neutron Star";
                    remnant.color = "#00ffff";
                }
                newBodiesToAdd.push(remnant);
                setShockwaves(prev => [...prev, { position: pos, age: 0, type: 'supernova' }]);
                continue;
            }

            // 3. Black Hole + Black Hole = MEGA BLACK HOLE
            if (bodyA.type === 'blackhole' && bodyB.type === 'blackhole') {
                const totalMass = bodyA.mass + bodyB.mass;
                const newVel = {
                    x: (bodyA.velocity.x * bodyA.mass + bodyB.velocity.x * bodyB.mass) / totalMass,
                    y: (bodyA.velocity.y * bodyA.mass + bodyB.velocity.y * bodyB.mass) / totalMass,
                    z: (bodyA.velocity.z * bodyA.mass + bodyB.velocity.z * bodyB.mass) / totalMass,
                };
                
                if (bodyA.mass > bodyB.mass) {
                    bodyA.mass = totalMass;
                    bodyA.radius = Math.pow(Math.pow(bodyA.radius, 3) + Math.pow(bodyB.radius, 3), 1/3); // Volume addition approx
                    bodyA.velocity = newVel;
                    bodiesToRemove.add(bodyB.id);
                    setShockwaves(prev => [...prev, { position: bodyA.position, age: 0, type: 'kilonova' }]);
                } else {
                    bodyB.mass = totalMass;
                    bodyB.radius = Math.pow(Math.pow(bodyA.radius, 3) + Math.pow(bodyB.radius, 3), 1/3);
                    bodyB.velocity = newVel;
                    bodiesToRemove.add(bodyA.id);
                    setShockwaves(prev => [...prev, { position: bodyB.position, age: 0, type: 'kilonova' }]);
                }
                continue;
            }

            // 4. Standard Collision (Planet/Asteroid) -> Momentum Conservation Merge
            const totalMass = bodyA.mass + bodyB.mass;
            const newVel = {
                x: (bodyA.velocity.x * bodyA.mass + bodyB.velocity.x * bodyB.mass) / totalMass,
                y: (bodyA.velocity.y * bodyA.mass + bodyB.velocity.y * bodyB.mass) / totalMass,
                z: (bodyA.velocity.z * bodyA.mass + bodyB.velocity.z * bodyB.mass) / totalMass,
            };

            if (bodyA.mass >= bodyB.mass) {
                bodyA.mass = totalMass;
                bodyA.velocity = newVel;
                bodiesToRemove.add(bodyB.id);
            } else {
                bodyB.mass = totalMass;
                bodyB.velocity = newVel;
                bodiesToRemove.add(bodyA.id);
            }
            continue;
        }

        // Gravity Calculation
        const force = (G_CONSTANT * bodyA.mass * bodyB.mass) / distSq;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const fz = (dz / dist) * force;
        
        if (bodyA.type !== 'wormhole') {
             bodyA.velocity.x += (fx / bodyA.mass) * dt;
             bodyA.velocity.y += (fy / bodyA.mass) * dt;
             bodyA.velocity.z += (fz / bodyA.mass) * dt;
        }

        if (bodyB.type !== 'wormhole') {
            bodyB.velocity.x -= (fx / bodyB.mass) * dt;
            bodyB.velocity.y -= (fy / bodyB.mass) * dt;
            bodyB.velocity.z -= (fz / bodyB.mass) * dt;
        }
      }

      bodyA.position.x += bodyA.velocity.x * dt;
      bodyA.position.y += bodyA.velocity.y * dt;
      bodyA.position.z += bodyA.velocity.z * dt;
    }

    currentBodies = currentBodies.filter(b => !bodiesToRemove.has(b.id));
    currentBodies = [...currentBodies, ...newBodiesToAdd];
    setBodies(currentBodies);

  }, [isPaused]);

  return (
    <SimulationContext.Provider value={{
      bodies,
      draggedType,
      setDraggedType,
      spawnBodyAt,
      createAsteroidBelt,
      createWormholePair,
      resetUniverse,
      loadUniverse,
      updateBodyName,
      selectedBodyId,
      selectBody,
      deleteBody,
      stepSimulation,
      isPaused,
      togglePause,
      inGalaxyView,
      setInGalaxyView,
      isDraggingBody,
      setIsDraggingBody,
      shockwaves
    }}>
      {children}
    </SimulationContext.Provider>
  );
};