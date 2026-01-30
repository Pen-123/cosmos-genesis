import React, { useState } from 'react';
import { useSimulation } from './SimulationContext';
import { Sun, Disc, Circle, Save, Pause, Play, Trash2, Edit2, X, Thermometer, Wind, Droplets, Hexagon, Zap, Layers } from 'lucide-react';
import { CelestialBodyData, BodyType } from '../types';

export const UI: React.FC = () => {
  const { 
    setDraggedType,
    draggedType,
    createAsteroidBelt,
    createWormholePair,
    bodies, 
    selectedBodyId, 
    updateBodyName, 
    selectBody, 
    deleteBody,
    isPaused,
    togglePause,
    loadUniverse,
    resetUniverse,
    inGalaxyView
  } = useSimulation();

  const [showSaves, setShowSaves] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState('');

  const selectedBody = bodies.find(b => b.id === selectedBodyId);

  const handleSave = (slot: number) => {
    localStorage.setItem(`universe_save_${slot}`, JSON.stringify(bodies));
    alert(`Universe saved to slot ${slot}`);
  };

  const handleLoad = (slot: number) => {
    const data = localStorage.getItem(`universe_save_${slot}`);
    if (data) {
      try {
        const parsed = JSON.parse(data) as CelestialBodyData[];
        if (Array.isArray(parsed)) {
            loadUniverse(parsed);
            setShowSaves(false);
        }
      } catch (e) {
        alert('Save file corrupted.');
      }
    } else {
        alert('Slot is empty.');
    }
  };

  const startRename = () => {
    if (selectedBody) {
        setTempName(selectedBody.name);
        setEditingName(true);
    }
  };

  const submitRename = () => {
      if (selectedBodyId && tempName.trim()) {
          updateBodyName(selectedBodyId, tempName);
          setEditingName(false);
      }
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-20 text-white select-none overflow-hidden">
      
      {/* Top Bar */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-black/60 backdrop-blur-md p-4 rounded-lg border border-white/10 shadow-lg">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                COSMOS GENESIS
            </h1>
            <div className="text-xs text-gray-400 mt-1">
                Bodies: {bodies.length} | Status: {isPaused ? 'PAUSED' : 'RUNNING'}
            </div>
            {inGalaxyView && (
                 <div className="text-purple-400 font-bold mt-2 animate-pulse">
                     GALAXY VIEW - Zoom in to enter a new system
                 </div>
            )}
            {draggedType && !inGalaxyView && (
                <div className="text-yellow-400 font-bold animate-pulse mt-2 text-sm border border-yellow-500/50 p-2 rounded bg-yellow-900/20">
                    MODE: {draggedType.toUpperCase()} <br/>
                    <span className="font-normal text-xs text-gray-300">Click to Auto-Orbit OR <span className="text-white font-bold">Drag to Slingshot</span></span>
                </div>
            )}
        </div>

        <div className="flex gap-2">
            <button onClick={togglePause} className="p-3 bg-gray-800 hover:bg-gray-700 rounded-full border border-gray-600 transition-colors">
                {isPaused ? <Play size={20} /> : <Pause size={20} />}
            </button>
            <button onClick={() => setShowSaves(!showSaves)} className="p-3 bg-blue-900 hover:bg-blue-800 rounded-full border border-blue-600 transition-colors">
                <Save size={20} />
            </button>
        </div>
      </div>

      {/* Selected Body Info */}
      {selectedBody && !inGalaxyView && (
          <div className="absolute right-4 top-24 w-80 bg-black/80 backdrop-blur-md p-6 rounded-xl border border-white/20 pointer-events-auto transition-all max-h-[80vh] overflow-y-auto shadow-2xl z-30">
               <div className="flex justify-between items-center mb-4">
                   {editingName ? (
                       <div className="flex items-center gap-2 w-full">
                           <input type="text" value={tempName} onChange={(e) => setTempName(e.target.value)} className="bg-gray-800 border border-gray-600 text-white px-2 py-1 rounded w-full" autoFocus />
                           <button onClick={submitRename} className="text-green-400"><Save size={16} /></button>
                       </div>
                   ) : (
                       <>
                        <h2 className="text-xl font-bold truncate text-shadow">{selectedBody.name}</h2>
                        <div className="flex gap-2">
                            <button onClick={startRename} className="text-gray-400 hover:text-white"><Edit2 size={16} /></button>
                            <button onClick={() => selectBody(null)} className="text-gray-400 hover:text-white"><X size={16} /></button>
                        </div>
                       </>
                   )}
               </div>
               
               {selectedBody.flagUrl && (
                   <div className="mb-4 flex justify-center border border-gray-700 bg-black p-2 rounded">
                       <img src={selectedBody.flagUrl} alt="Flag" className="h-16 w-auto" />
                   </div>
               )}

               <div className="space-y-3 text-sm text-gray-300">
                   <div className="grid grid-cols-2 gap-2 text-xs">
                       <div className="bg-gray-900 p-2 rounded">Type: <span className="text-white capitalize">{selectedBody.type}</span></div>
                       <div className="bg-gray-900 p-2 rounded">Mass: <span className="text-white">{selectedBody.mass.toFixed(1)}</span></div>
                   </div>

                   {/* Wormhole Stats */}
                   {selectedBody.type === 'wormhole' && (
                       <div className={`p-2 rounded border ${selectedBody.isStable ? 'border-blue-500 bg-blue-900/30' : 'border-red-500 bg-red-900/30'}`}>
                           <div className="font-bold text-center">{selectedBody.isStable ? 'STABLE WORMHOLE' : 'UNSTABLE WORMHOLE'}</div>
                           <div className="text-xs text-center mt-1 text-gray-400">{selectedBody.isStable ? 'Safe for travel' : 'Risk of destruction'}</div>
                       </div>
                   )}

                   {/* Planet Stats */}
                   {selectedBody.type === 'planet' && (
                       <>
                           <div className="h-px bg-gray-700 my-2" />
                           <div className="flex items-center gap-2"><Thermometer size={14} className="text-red-400" /> Temp: {selectedBody.temperature.toFixed(0)} K</div>
                           <div className="flex items-center gap-2"><Wind size={14} className="text-gray-400" /> Atmos: {(selectedBody.atmosphereDensity * 100).toFixed(0)}%</div>
                           <div className="flex items-center gap-2"><Droplets size={14} className="text-blue-400" /> Water: {(selectedBody.waterLevel * 100).toFixed(0)}%</div>
                           <div className="bg-gray-800 p-2 rounded mt-2">
                               <div className="text-xs text-gray-500 uppercase">Biome</div>
                               <div className="font-bold text-white capitalize">{selectedBody.biome}</div>
                           </div>
                           {selectedBody.isGasGiant && (
                               <div className="text-center text-xs text-yellow-500 font-bold border border-yellow-900 rounded p-1">GAS GIANT</div>
                           )}
                           {selectedBody.isTidallyLocked && (
                               <div className="text-center text-xs text-purple-400 font-bold border border-purple-900 rounded p-1 mt-1">TIDALLY LOCKED</div>
                           )}
                           {selectedBody.isRogue && (
                               <div className="text-center text-xs text-blue-400 font-bold border border-blue-900 rounded p-1 mt-1">ROGUE PLANET</div>
                           )}
                           <div className="bg-gray-800 p-2 rounded">
                               <div className="text-xs text-gray-500 uppercase">Life Status</div>
                               <div className={`font-bold capitalize ${selectedBody.isHabitable ? 'text-green-400' : 'text-gray-500'}`}>
                                   {selectedBody.lifeForm || (selectedBody.isHabitable ? 'Habitable (Barren)' : 'Uninhabitable')}
                               </div>
                           </div>
                       </>
                   )}

                   {/* Star Stats */}
                   {selectedBody.type === 'sun' && (
                       <>
                           <div className="h-px bg-gray-700 my-2" />
                           <div>Stage: <span className="text-yellow-400 capitalize">{selectedBody.starStage}</span></div>
                           {selectedBody.fuel !== undefined && (
                               <div>
                                   <div className="flex justify-between text-xs mb-1"><span>Fuel</span><span>{selectedBody.fuel.toFixed(1)}%</span></div>
                                   <div className="h-1 bg-gray-700 rounded-full overflow-hidden"><div className="h-full bg-orange-500" style={{ width: `${selectedBody.fuel}%` }}></div></div>
                               </div>
                           )}
                       </>
                   )}

                   {selectedBody.conquestProgress > 0 && (
                       <div className="mt-2 p-2 bg-red-900/30 border border-red-900 rounded">
                           <div className="flex justify-between text-xs mb-1 text-red-200"><span>Conquest Progress</span><span>{selectedBody.conquestProgress.toFixed(0)}%</span></div>
                           <div className="h-2 w-full bg-gray-900 rounded-full"><div className="h-full bg-red-600" style={{ width: `${selectedBody.conquestProgress}%` }} /></div>
                       </div>
                   )}
               </div>

               <button onClick={() => deleteBody(selectedBody.id)} className="mt-6 w-full py-2 bg-red-900/50 hover:bg-red-900 border border-red-700 rounded flex items-center justify-center gap-2 text-red-200 transition-colors">
                   <Trash2 size={16} /> Destroy
               </button>
          </div>
      )}

      {/* Save Modal */}
      {showSaves && (
          <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center pointer-events-auto">
              <div className="bg-gray-900 border border-gray-700 p-8 rounded-2xl w-full max-w-md shadow-2xl">
                  <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-bold text-white">Archives</h2>
                      <button onClick={() => setShowSaves(false)}><X className="text-gray-400" /></button>
                  </div>
                  <div className="space-y-3">
                      {[1, 2, 3, 4, 5].map(slot => (
                          <div key={slot} className="flex gap-2 items-center p-3 bg-gray-800 rounded-lg hover:border-blue-500 border border-gray-700">
                              <span className="font-mono text-gray-400 w-8">#{slot}</span>
                              <div className="flex-1 text-sm text-gray-300">Save Slot {slot}</div>
                              <button onClick={() => handleSave(slot)} className="px-3 py-1 bg-blue-600 rounded text-xs font-bold">SAVE</button>
                              <button onClick={() => handleLoad(slot)} className="px-3 py-1 bg-green-600 rounded text-xs font-bold">LOAD</button>
                          </div>
                      ))}
                  </div>
                  <div className="mt-6 pt-4 border-t border-gray-700">
                      <button onClick={() => { resetUniverse(); setShowSaves(false); }} className="w-full py-3 bg-red-600 hover:bg-red-500 rounded font-bold">RESET UNIVERSE</button>
                  </div>
              </div>
          </div>
      )}

      {/* Toolbar - Hide in Galaxy View */}
      {!inGalaxyView && (
          <div className="flex justify-center pb-8 pointer-events-auto w-full">
              <div className="bg-gray-900/90 backdrop-blur-xl p-2 rounded-2xl border border-gray-700 shadow-2xl flex gap-4 overflow-x-auto max-w-[90vw]">
                  <ToolButton 
                    active={draggedType === 'sun'}
                    icon={<Sun className="text-yellow-400" />} 
                    label="Sun" 
                    onClick={() => setDraggedType(draggedType === 'sun' ? null : 'sun')} 
                  />
                  <ToolButton 
                    active={draggedType === 'planet'}
                    icon={<Circle className="text-blue-400" />} 
                    label="Planet" 
                    onClick={() => setDraggedType(draggedType === 'planet' ? null : 'planet')} 
                  />
                  <ToolButton 
                    active={draggedType === 'blackhole'}
                    icon={<Disc className="text-orange-400" />} 
                    label="Black Hole" 
                    onClick={() => setDraggedType(draggedType === 'blackhole' ? null : 'blackhole')} 
                  />
                  
                  {/* Asteroid Tools Group */}
                   <div className="flex flex-col items-center gap-1 border-l border-r border-gray-700 px-2">
                        <div className="flex gap-1">
                             <ToolButton 
                                active={draggedType === 'asteroid'}
                                icon={<Hexagon className="text-gray-400" size={20} />} 
                                label="Asteroid" 
                                small
                                onClick={() => setDraggedType(draggedType === 'asteroid' ? null : 'asteroid')} 
                            />
                             <ToolButton 
                                active={false}
                                icon={<Layers className="text-gray-500" size={20} />} 
                                label="Belt" 
                                small
                                onClick={createAsteroidBelt} 
                            />
                        </div>
                   </div>

                  <ToolButton 
                    active={draggedType === 'wormhole'}
                    icon={<Zap className="text-cyan-400" />} 
                    label="Wormhole" 
                    onClick={() => setDraggedType(draggedType === 'wormhole' ? null : 'wormhole')} 
                  />
              </div>
          </div>
      )}
    </div>
  );
};

const ToolButton: React.FC<{ icon: React.ReactNode, label: string, onClick: () => void, active: boolean, small?: boolean }> = ({ icon, label, onClick, active, small }) => (
    <button 
        onClick={onClick}
        className={`flex flex-col items-center justify-center gap-1 ${small ? 'px-3 py-2' : 'px-6 py-3'} rounded-xl transition-all active:scale-95 group ${active ? 'bg-white/20 ring-2 ring-white' : 'hover:bg-white/10'}`}
    >
        <div className={`group-hover:scale-110 transition-transform duration-300 ${active ? 'scale-110' : ''}`}>
            {icon}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 group-hover:text-white">
            {label}
        </span>
    </button>
);