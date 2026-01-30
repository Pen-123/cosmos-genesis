import React, { Suspense } from 'react';
import { SimulationProvider } from './components/SimulationContext';
import { Scene } from './components/Scene';
import { UI } from './components/UI';

const App: React.FC = () => {
  return (
    <div className="w-full h-full bg-black relative">
      <SimulationProvider>
        {/* 3D Layer */}
        <div className="absolute inset-0 z-0">
          <Suspense fallback={<div className="flex items-center justify-center h-full text-white">Initializing Universe...</div>}>
            <Scene />
          </Suspense>
        </div>
        
        {/* UI Layer */}
        <UI />
      </SimulationProvider>
    </div>
  );
};

export default App;