import React, { useRef, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, Billboard, Trail, Sparkles, MeshTransmissionMaterial, MeshDistortMaterial, Cloud, Float } from '@react-three/drei';
import * as THREE from 'three';
import { CelestialBodyData } from '../types';
import { useSimulation } from './SimulationContext';
import { getBiomeColor } from '../utils';

// --- VISUAL OPTIMIZATION CONFIG ---
const CULL_DISTANCE = 3000;
const LOD_DISTANCE = 1500;

// --- Sub-Components ---

const StarVisual: React.FC<{ data: CelestialBodyData; isSelected: boolean }> = ({ data, isSelected }) => {
    let color = new THREE.Color(data.color);
    let glowSize = 6;
    let coreSize = 1;

    if (data.starStage === 'red-giant') { color = new THREE.Color('#ff3300'); glowSize = 8; }
    if (data.starStage === 'white-dwarf') { color = new THREE.Color('#aaccff'); coreSize = 0.5; glowSize = 3; }
    if (data.starStage === 'main-sequence') { color = new THREE.Color('#ffaa00'); }
    if (data.starStage === 'neutron-star') { color = new THREE.Color('#00ffff'); coreSize = 0.3; glowSize = 4; }

    const gradientMap = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 128; canvas.height = 128;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
            gradient.addColorStop(0, 'white');
            gradient.addColorStop(0.2, color.getStyle());
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            ctx.fillRect(0,0,128,128);
        }
        return new THREE.CanvasTexture(canvas);
    }, [color.getHexString()]);

    return (
        <group>
            {/* Core Plasma Surface */}
            <mesh scale={[coreSize, coreSize, coreSize]}>
                <sphereGeometry args={[data.radius, 32, 32]} />
                <MeshDistortMaterial 
                    color={color} 
                    emissive={color}
                    emissiveIntensity={3}
                    roughness={0}
                    speed={data.starStage === 'neutron-star' ? 10 : 2}
                    distort={0.15}
                    radius={1}
                />
            </mesh>
            
            {/* Corona Glow */}
            <Billboard>
                <mesh scale={[data.radius * glowSize, data.radius * glowSize, 1]}>
                    <planeGeometry />
                    <meshBasicMaterial 
                        map={gradientMap}
                        transparent 
                        opacity={0.6}
                        depthWrite={false}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            </Billboard>

            <pointLight distance={data.radius * 200} intensity={2} color={color} decay={2} />
        </group>
    );
};

const BlackHoleVisual: React.FC<{ data: CelestialBodyData }> = ({ data }) => {
    const diskTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 512;
        const ctx = canvas.getContext('2d');
        if(ctx) {
            // Complex multi-ring gradient
            const g = ctx.createRadialGradient(256, 256, 100, 256, 256, 250);
            g.addColorStop(0, 'rgba(0,0,0,0)');
            g.addColorStop(0.1, 'rgba(255, 150, 50, 0.9)');
            g.addColorStop(0.3, 'rgba(255, 200, 100, 1)');
            g.addColorStop(0.5, 'rgba(200, 50, 0, 0.6)');
            g.addColorStop(0.7, 'rgba(100, 0, 0, 0.3)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0,0,512,512);
            
            // Accretion Noise
            for(let i=0; i<10000; i++) {
                const angle = Math.random() * Math.PI * 2;
                const r = 100 + Math.random() * 140;
                const size = Math.random() * 3;
                ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
                ctx.fillRect(256 + Math.cos(angle)*r, 256 + Math.sin(angle)*r, size, size);
            }
        }
        return new THREE.CanvasTexture(canvas);
    }, []);

    return (
        <group>
            {/* Event Horizon */}
            <mesh>
                <sphereGeometry args={[data.radius, 64, 64]} />
                <meshBasicMaterial color="#000000" />
            </mesh>

            {/* Gravity Lens Sphere */}
            <mesh scale={[2.8, 2.8, 2.8]}>
                <sphereGeometry args={[data.radius, 32, 32]} />
                <MeshTransmissionMaterial 
                    backside
                    backsideThickness={10}
                    thickness={5} 
                    chromaticAberration={0.2} 
                    anisotropy={0.5} 
                    distortion={4} 
                    distortionScale={1} 
                    temporalDistortion={0.1} 
                    ior={2.0} 
                    color={"#ffffff"} 
                    roughness={0}
                />
            </mesh>

            {/* Accretion Disk - Tilted */}
            <mesh rotation={[Math.PI / 2.3, 0, 0]}>
                <ringGeometry args={[data.radius * 1.5, data.radius * 6, 128]} />
                <meshBasicMaterial 
                    map={diskTexture}
                    side={THREE.DoubleSide} 
                    transparent 
                    opacity={1}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>
            
            {/* Photon Ring */}
             <mesh>
                <ringGeometry args={[data.radius * 1.1, data.radius * 1.2, 64]} />
                <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} blending={THREE.AdditiveBlending} opacity={0.8} transparent />
            </mesh>
        </group>
    );
};

const WormholeVisual: React.FC<{ data: CelestialBodyData }> = ({ data }) => {
    // Interstellar-style Spherical Lens
    return (
        <group>
              <mesh>
                  <sphereGeometry args={[data.radius, 64, 64]} />
                  <MeshTransmissionMaterial 
                      backside
                      thickness={3} 
                      chromaticAberration={1} 
                      distortion={3} 
                      distortionScale={0.4}
                      temporalDistortion={0.1}
                      ior={1.1} // Low IOR for "looking through" effect
                      color={data.isStable ? "#ccffff" : "#ffcccc"}
                      background={new THREE.Color("#000000")}
                  />
              </mesh>
              {/* Caustic Rim */}
              <mesh scale={[1.05, 1.05, 1.05]}>
                  <sphereGeometry args={[data.radius, 64, 64]} />
                  <meshBasicMaterial color={data.isStable ? "#00ffff" : "#ff0000"} wireframe transparent opacity={0.05} />
              </mesh>
              <Sparkles count={50} scale={data.radius * 3} color={data.isStable ? "cyan" : "red"} speed={1} size={10} />
        </group>
    );
};

const PlanetMaterial: React.FC<{ data: CelestialBodyData, isSelected: boolean, lod: boolean }> = ({ data, isSelected, lod }) => {
    const color = new THREE.Color(getBiomeColor(data.biome));
    if (lod) return <meshBasicMaterial color={color} />;

    return (
        <meshStandardMaterial 
            color={color}
            roughness={data.biome === 'ocean' ? 0.2 : 0.8}
            metalness={data.biome === 'ocean' ? 0.5 : 0.0}
            emissive={data.lifeForm === 'Civilization' ? '#ffffaa' : '#000000'}
            emissiveIntensity={data.lifeForm === 'Civilization' ? (Math.sin(Date.now() / 500) * 0.5 + 0.5) : 0}
        />
    );
};

export const CelestialBodyMesh: React.FC<{ data: CelestialBodyData }> = ({ data }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { selectBody, selectedBodyId, inGalaxyView } = useSimulation();
  const { camera } = useThree();
  const [visible, setVisible] = useState(true);
  const [lod, setLod] = useState(false);
  
  const isSelected = selectedBodyId === data.id;

  useFrame(() => {
      if (!meshRef.current) return;
      meshRef.current.position.set(data.position.x, data.position.y, data.position.z);
      
      const dist = camera.position.distanceTo(meshRef.current.position);
      if (dist > CULL_DISTANCE && !isSelected && data.mass < 100) { if(visible) setVisible(false); } 
      else { if(!visible) setVisible(true); }

      if (dist > LOD_DISTANCE && !isSelected) { if(!lod) setLod(true); } 
      else { if(lod) setLod(false); }

      if (!visible) return;

      if (data.type === 'wormhole') {
          meshRef.current.rotation.z += 0.01;
          meshRef.current.lookAt(camera.position); 
      } else if (data.type !== 'rocket' && data.type !== 'asteroid') {
          if (!data.isTidallyLocked) meshRef.current.rotation.y += (0.01 / Math.sqrt(data.mass || 1)); 
      } else if (data.type === 'rocket' && data.velocity.x !== 0) {
          meshRef.current.lookAt(meshRef.current.position.x + data.velocity.x, meshRef.current.position.y + data.velocity.y, meshRef.current.position.z + data.velocity.z);
      }
  });

  if (inGalaxyView || !visible) return null;

  const handlePointerDown = (e: any) => { e.stopPropagation(); selectBody(data.id); };

  if (data.type === 'sun') {
      return (
          <group position={[data.position.x, data.position.y, data.position.z]} ref={meshRef as any} onClick={handlePointerDown}>
              <StarVisual data={data} isSelected={isSelected} />
              {(isSelected) && <Billboard follow={true} position={[0, data.radius * 1.5, 0]}><Text fontSize={data.radius} color="#ffff00">{data.name}</Text></Billboard>}
          </group>
      );
  }

  if (data.type === 'blackhole') {
      return (
          <group position={[data.position.x, data.position.y, data.position.z]} ref={meshRef as any} onClick={handlePointerDown}>
              <BlackHoleVisual data={data} />
              <Billboard position={[0, data.radius * 6, 0]}><Text fontSize={5} color="white">{data.name}</Text></Billboard>
          </group>
      );
  }

  if (data.type === 'wormhole') {
      return (
          <group position={[data.position.x, data.position.y, data.position.z]} ref={meshRef as any} onClick={handlePointerDown}>
              <WormholeVisual data={data} />
          </group>
      );
  }

  if (data.type === 'rocket') {
      return (
          <group>
              <mesh ref={meshRef} position={[data.position.x, data.position.y, data.position.z]}>
                  <coneGeometry args={[0.2, 0.6, 8]} />
                  <meshStandardMaterial color="#00ff00" emissive="#00ff00" emissiveIntensity={2} />
              </mesh>
              <Trail width={0.2} length={5} color="#00ff00" target={meshRef} attenuation={(t) => t} />
          </group>
      );
  }

  if (data.type === 'asteroid') {
       return (
            <mesh ref={meshRef} onClick={handlePointerDown} position={[data.position.x, data.position.y, data.position.z]}>
                <dodecahedronGeometry args={[data.radius, 0]} />
                <meshStandardMaterial color="#666666" roughness={0.9} />
            </mesh>
       );
  }

  return (
    <group>
      <Trail width={lod ? 0 : data.radius * 2} length={lod ? 0 : 20} color={getBiomeColor(data.biome)} attenuation={(t) => t * t} interval={3}>
            <group rotation={[data.axialTilt || 0, 0, 0]}>
                <mesh ref={meshRef} onClick={handlePointerDown} onPointerOver={() => document.body.style.cursor = 'pointer'} onPointerOut={() => document.body.style.cursor = 'default'}>
                    <sphereGeometry args={[data.radius, lod ? 16 : 32, lod ? 16 : 32]} />
                    <PlanetMaterial data={data} isSelected={isSelected} lod={lod} />
                    {isSelected && <mesh scale={[1.1, 1.1, 1.1]}><sphereGeometry args={[data.radius, 32, 32]} /><meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.2} /></mesh>}
                    {data.atmosphereDensity > 0.5 && !data.isGasGiant && !lod && <mesh scale={[1.2, 1.2, 1.2]}><sphereGeometry args={[data.radius, 32, 32]} /><meshBasicMaterial color="#aaddff" transparent opacity={0.1} side={THREE.BackSide} blending={THREE.AdditiveBlending} /></mesh>}
                </mesh>
            </group>
      </Trail>
      <group position={[data.position.x, data.position.y, data.position.z]}>
        {data.ringSystem && !lod && <mesh rotation={[Math.PI/2 + data.ringSystem.rotation.x, data.ringSystem.rotation.y, data.ringSystem.rotation.z]}><ringGeometry args={[data.ringSystem.innerRadius, data.ringSystem.outerRadius, 64]} /><meshStandardMaterial color={data.ringSystem.color} side={THREE.DoubleSide} transparent opacity={data.ringSystem.opacity} /></mesh>}
        {data.flagUrl && !lod && <Billboard position={[0, data.radius * 1.5, 0]}><mesh><planeGeometry args={[1.5, 1]} /><meshBasicMaterial map={new THREE.TextureLoader().load(data.flagUrl)} transparent /></mesh></Billboard>}
        {(isSelected || data.mass > 5) && !lod && <Billboard follow={true} position={[0, data.radius + (data.flagUrl ? 2.5 : 1.5), 0]}><Text fontSize={Math.max(1, data.radius * 0.5)} color={isSelected ? "#ffff00" : "white"} outlineWidth={0.05} outlineColor="#000000">{data.name}</Text></Billboard>}
      </group>
    </group>
  );
};

export const NebulaField: React.FC = () => {
    return (
        <group>
            <Float speed={0.5} rotationIntensity={0.2} floatIntensity={0.5}>
                <Cloud position={[-100, 20, -100]} opacity={0.2} speed={0.1} segments={20} color="#440066" bounds={[50, 20, 50]} />
                <Cloud position={[100, -20, 100]} opacity={0.15} speed={0.1} segments={20} color="#002266" bounds={[50, 20, 50]} />
                <Cloud position={[0, 50, -150]} opacity={0.1} speed={0.1} segments={20} color="#661100" bounds={[100, 20, 50]} />
                <Cloud position={[-200, 0, 50]} opacity={0.1} speed={0.1} segments={10} color="#006644" bounds={[40, 10, 40]} />
            </Float>
            <Sparkles count={500} scale={1000} size={4} speed={0.2} opacity={0.4} color="#ffffff" />
        </group>
    );
};

export const GalaxyVisuals: React.FC = () => {
    return (
        <group>
             <points>
                 <bufferGeometry>
                     <bufferAttribute attach="attributes-position" count={10000} itemSize={3} array={new Float32Array(Array.from({length: 30000}, () => (Math.random() - 0.5) * 5000))} />
                 </bufferGeometry>
                 <pointsMaterial size={8} color="#ffffff" sizeAttenuation transparent opacity={0.6} />
             </points>
             <mesh><sphereGeometry args={[500, 64, 64]} /><meshBasicMaterial color="#ffddaa" transparent opacity={0.1} /></mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1500, 400, 32, 100]} /><meshBasicMaterial color="#442288" transparent opacity={0.15} blending={THREE.AdditiveBlending} /></mesh>
        </group>
    );
};