import React from 'react';
import { OrbitControls } from '@react-three/drei';
import { useSimulation } from './SimulationContext';

export const CameraControls: React.FC = () => {
  const { isDraggingBody, draggedType } = useSimulation();
  
  // Disable camera interaction when the user is performing game actions (slingshotting)
  // or is in placement mode to prevent accidental panning while trying to click.
  const enabled = !isDraggingBody && !draggedType;

  return (
    <OrbitControls
      enabled={enabled}
      enableDamping={true}
      dampingFactor={0.05}
      minDistance={10}
      maxDistance={3000}
      zoomSpeed={1.2}
      rotateSpeed={0.5}
      panSpeed={0.5}
      makeDefault
    />
  );
};