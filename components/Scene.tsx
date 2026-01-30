import React, { useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, Line } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise, Glitch } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useSimulation } from './SimulationContext';
import { CelestialBodyMesh, GalaxyVisuals, NebulaField } from './Visuals';
import { CameraControls } from './CameraControls';
import { Vector2 } from 'three';

const SimulationLoop = () => {
    const { stepSimulation } = useSimulation();
    useFrame((_, delta) => {
        stepSimulation(delta);
    });
    return null;
};

// Controls the Cosmic Radiation Glitch Effect
const RadiationEffect = () => {
    const { bodies } = useSimulation();
    const { camera } = useThree();
    const [glitchActive, setGlitchActive] = useState(false);
    const [glitchStrength, setGlitchStrength] = useState(new Vector2(0, 0));

    useFrame(() => {
        let maxInterference = 0;
        
        bodies.forEach(b => {
            if (b.type === 'blackhole') {
                const dist = camera.position.distanceTo(new THREE.Vector3(b.position.x, b.position.y, b.position.z));
                const threshold = b.radius * 8; // Radiation zone
                if (dist < threshold) {
                    const intensity = 1 - (dist / threshold);
                    if (intensity > maxInterference) maxInterference = intensity;
                }
            }
        });

        if (maxInterference > 0) {
            setGlitchActive(true);
            setGlitchStrength(new Vector2(maxInterference * 0.5, maxInterference * 0.5));
        } else {
            setGlitchActive(false);
        }
    });

    return (
        <EffectComposer disableNormalPass>
            <Bloom luminanceThreshold={0.5} mipmapBlur intensity={1.5} radius={0.5} />
            <Vignette eskil={false} offset={0.1} darkness={0.6} />
            <Noise opacity={0.05} />
            <Glitch 
                active={glitchActive}
                ratio={0.85}
                delay={new Vector2(0, 1)}
                strength={glitchStrength}
                duration={new Vector2(0.1, 0.3)}
            />
        </EffectComposer>
    );
};

const GalaxyZoomController = () => {
    const { camera } = useThree();
    const { setInGalaxyView, inGalaxyView, resetUniverse } = useSimulation();
    const lastPos = useRef(new THREE.Vector3());

    useFrame(() => {
        const dist = camera.position.length();
        
        if (dist > 3500 && !inGalaxyView) {
            setInGalaxyView(true);
        } else if (dist < 2500 && inGalaxyView) {
            setInGalaxyView(false);
            if (camera.position.distanceTo(lastPos.current) > 300) {
                 resetUniverse();
            }
        }

        if (!inGalaxyView) {
            lastPos.current.copy(camera.position);
        }
    });
    return null;
};

const DragManager = () => {
    const { draggedType, spawnBodyAt, setIsDraggingBody } = useSimulation();
    const planeRef = useRef<THREE.Mesh>(null);
    const [startPoint, setStartPoint] = useState<THREE.Vector3 | null>(null);
    const [currentPoint, setCurrentPoint] = useState<THREE.Vector3 | null>(null);

    const onPointerDown = (e: any) => {
        if (draggedType) {
            e.stopPropagation(); 
            setStartPoint(e.point.clone());
            setCurrentPoint(e.point.clone());
            setIsDraggingBody(true); 
        }
    };

    const onPointerMove = (e: any) => {
        if (startPoint && draggedType) {
             e.stopPropagation();
             setCurrentPoint(e.point.clone());
        }
    };

    const onPointerUp = (e: any) => {
        if (draggedType && startPoint) {
            e.stopPropagation();
            
            const endPoint = e.point.clone();
            const pullVector = new THREE.Vector3().subVectors(startPoint, endPoint);
            
            let velocity = undefined;
            if (pullVector.length() > 2) {
                // Slingshot velocity
                velocity = { x: pullVector.x * 0.5, y: 0, z: pullVector.z * 0.5 };
            }

            spawnBodyAt(draggedType, { x: startPoint.x, y: 0, z: startPoint.z }, velocity);
            
            setStartPoint(null);
            setCurrentPoint(null);
            setIsDraggingBody(false); 
        }
    };

    if (!draggedType) return null;

    return (
        <group>
            <mesh 
                ref={planeRef} 
                rotation={[-Math.PI / 2, 0, 0]} 
                position={[0, 0, 0]} 
                visible={false} 
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
            >
                <planeGeometry args={[5000, 5000]} />
                <meshBasicMaterial />
            </mesh>
            
            {/* Slingshot Visual Line */}
            {startPoint && currentPoint && (
                <Line 
                    points={[startPoint, currentPoint]} 
                    color={currentPoint.distanceTo(startPoint) > 10 ? "#ff0000" : "#ffffff"} 
                    lineWidth={2} 
                    dashed={true}
                    dashSize={2}
                    gapSize={1}
                />
            )}
        </group>
    );
};

// Visual Shockwave Effect
const Shockwaves = () => {
    const { shockwaves } = useSimulation();
    return (
        <group>
            {shockwaves.map((s, i) => {
                let color = "#ffffff";
                if (s.type === 'supernova') color = "#ffaa00";
                if (s.type === 'kilonova') color = "#ff00ff";
                if (s.type === 'implosion') color = "#00ffff";

                return (
                    <mesh key={i} position={[s.position.x, s.position.y, s.position.z]} rotation={[-Math.PI / 2, 0, 0]}>
                        <ringGeometry args={[s.age * 20, s.age * 20 + 5, 64]} />
                        <meshBasicMaterial color={color} transparent opacity={1 - (s.age / 15)} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
                    </mesh>
                );
            })}
        </group>
    );
};

const SceneContent: React.FC = () => {
  const { bodies, draggedType, inGalaxyView } = useSimulation();
  
  React.useEffect(() => {
      document.body.style.cursor = draggedType ? 'crosshair' : 'default';
  }, [draggedType]);

  return (
    <>
      <color attach="background" args={['#000005']} />
      
      {/* Dramatic Lighting */}
      <ambientLight intensity={0.05} />
      <pointLight position={[0, 100, 0]} intensity={0.2} />
      
      {/* Background & Atmosphere */}
      <Stars radius={400} depth={100} count={20000} factor={6} saturation={1} fade speed={0.2} />
      
      {!inGalaxyView && <NebulaField />}
      {inGalaxyView && <GalaxyVisuals />}
      
      <CameraControls />
      <SimulationLoop />
      <GalaxyZoomController />
      <DragManager />
      <Shockwaves />

      {/* Bodies */}
      {bodies.map(body => (
        <CelestialBodyMesh key={body.id} data={body} />
      ))}

      <RadiationEffect />
    </>
  );
};

export const Scene: React.FC = () => {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 120, 120], fov: 50, far: 8000 }}
      gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
      dpr={[1, 2]} 
    >
      <SceneContent />
    </Canvas>
  );
};