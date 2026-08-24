import React from 'react';
import { Volume2, Sliders, Activity, Sparkles, Radio } from 'lucide-react';
import { DeckState } from '../types';

interface CenterMixerProps {
  deckA: DeckState;
  deckB: DeckState;
  crossfader: number; // -1 to +1
  crossfaderCurve: 'smooth' | 'scratch' | 'equal';
  masterVU: number;
  onCrossfaderChange: (val: number) => void;
  onCrossfaderCurveChange: (curve: 'smooth' | 'scratch' | 'equal') => void;
  onVolumeChange: (deckId: 'A' | 'B', val: number) => void;
  onGainChange: (deckId: 'A' | 'B', val: number) => void;
  onEQChange: (deckId: 'A' | 'B', band: 'high' | 'mid' | 'low', val: number) => void;
  onFilterChange: (deckId: 'A' | 'B', val: number) => void;
  onToggleFX: (deckId: 'A' | 'B', fx: 'echo' | 'flanger' | 'bitcrush') => void;
}

export const CenterMixer: React.FC<CenterMixerProps> = ({
  deckA,
  deckB,
  crossfader,
  crossfaderCurve,
  masterVU,
  onCrossfaderChange,
  onCrossfaderCurveChange,
  onVolumeChange,
  onGainChange,
  onEQChange,
  onFilterChange,
  onToggleFX,
}) => {
  // Helper for LED VU meter bars
  const renderVUMeter = (level: number, label: string) => {
    const segments = 10;
    const activeSegments = Math.round(level * segments * 1.6);

    return (
      <div className="flex flex-col items-center gap-0.5">
        <span className="text-[8px] font-mono text-zinc-400 font-bold">{label}</span>
        <div className="w-2.5 h-24 bg-zinc-950 rounded p-0.5 flex flex-col-reverse gap-[1.5px] border border-zinc-800">
          {Array.from({ length: segments }).map((_, idx) => {
            const isLit = idx < activeSegments;
            const isRed = idx >= 8;
            const isYellow = idx >= 6 && idx < 8;

            return (
              <div
                key={idx}
                className="w-full h-1.5 rounded-[1px] transition-opacity duration-75"
                style={{
                  backgroundColor: isRed ? '#ef4444' : isYellow ? '#f59e0b' : '#10b981',
                  opacity: isLit ? 1.0 : 0.15,
                  boxShadow: isLit ? `0 0 4px ${isRed ? '#ef4444' : isYellow ? '#f59e0b' : '#10b981'}` : 'none',
                }}
              />
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 flex flex-col gap-3 shadow-2xl select-none"
      id="center-mixer-panel"
    >
      {/* Mixer Top Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-1.5">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-black tracking-wider text-zinc-100">PRO DJ 2-CH MIXER</span>
        </div>

        {/* Master Output VU Meter */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {renderVUMeter(deckA.vuLevel, 'L')}
            {renderVUMeter(masterVU, 'MST')}
            {renderVUMeter(deckB.vuLevel, 'R')}
          </div>
        </div>
      </div>

      {/* 2-Channel EQ & Filter Strips */}
      <div className="grid grid-cols-2 gap-4">
        {/* Channel A Strip */}
        <div className="flex flex-col gap-2.5 bg-zinc-950/80 p-2.5 rounded-lg border border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-cyan-400">CH A</span>
            {/* GAIN Knob */}
            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono text-zinc-400">GAIN</span>
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.05"
                value={deckA.gain}
                onChange={(e) => onGainChange('A', parseFloat(e.target.value))}
                className="w-12 h-2 accent-cyan-400 cursor-pointer"
                title="Channel A Trim / Gain"
              />
            </div>
          </div>

          {/* 3-Band EQ (HI, MID, LOW) */}
          <div className="flex flex-col gap-2">
            {/* HIGH EQ */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-300">HI</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={deckA.eqHigh}
                onChange={(e) => onEQChange('A', 'high', parseFloat(e.target.value))}
                className="w-24 h-2 accent-cyan-400 cursor-pointer"
                title="High Frequencies"
              />
              <button
                onClick={() => onEQChange('A', 'high', 0.5)}
                className="text-[8px] font-mono text-zinc-400 hover:text-white px-1 bg-zinc-800 rounded border border-zinc-700/50"
              >
                0
              </button>
            </div>

            {/* MID EQ */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-300">MID</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={deckA.eqMid}
                onChange={(e) => onEQChange('A', 'mid', parseFloat(e.target.value))}
                className="w-24 h-2 accent-cyan-400 cursor-pointer"
                title="Mid Frequencies"
              />
              <button
                onClick={() => onEQChange('A', 'mid', 0.5)}
                className="text-[8px] font-mono text-zinc-400 hover:text-white px-1 bg-zinc-800 rounded border border-zinc-700/50"
              >
                0
              </button>
            </div>

            {/* LOW EQ */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-300">LOW</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={deckA.eqLow}
                onChange={(e) => onEQChange('A', 'low', parseFloat(e.target.value))}
                className="w-24 h-2 accent-cyan-400 cursor-pointer"
                title="Low Frequencies"
              />
              <button
                onClick={() => onEQChange('A', 'low', 0.5)}
                className="text-[8px] font-mono text-zinc-400 hover:text-white px-1 bg-zinc-800 rounded border border-zinc-700/50"
              >
                0
              </button>
            </div>
          </div>

          {/* Color Filter (HPF / LPF) */}
          <div className="flex flex-col gap-1 bg-zinc-900 p-1.5 rounded border border-zinc-800">
            <div className="flex items-center justify-between text-[9px] font-mono">
              <span className="text-zinc-400 font-bold">COLOR FILTER</span>
              <span className={deckA.filter < -0.05 ? 'text-amber-400 font-bold' : deckA.filter > 0.05 ? 'text-cyan-400 font-bold' : 'text-zinc-500'}>
                {deckA.filter < -0.05 ? 'LPF' : deckA.filter > 0.05 ? 'HPF' : 'FLAT'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={deckA.filter}
                onChange={(e) => onFilterChange('A', parseFloat(e.target.value))}
                className="w-full h-2 accent-cyan-400 cursor-pointer"
              />
              <button
                onClick={() => onFilterChange('A', 0)}
                className="text-[8px] font-mono text-zinc-400 bg-zinc-800 px-1 rounded hover:text-white border border-zinc-700/50"
              >
                CTR
              </button>
            </div>
          </div>

          {/* Channel A FX Toggles */}
          <div className="grid grid-cols-3 gap-1">
            <button
              onClick={() => onToggleFX('A', 'echo')}
              className={`py-1 rounded text-[9px] font-bold border transition-all ${
                deckA.echoActive
                  ? 'bg-cyan-500 text-black border-cyan-400'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              ECHO
            </button>
            <button
              onClick={() => onToggleFX('A', 'flanger')}
              className={`py-1 rounded text-[9px] font-bold border transition-all ${
                deckA.flangerActive
                  ? 'bg-cyan-500 text-black border-cyan-400'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              FLANG
            </button>
            <button
              onClick={() => onToggleFX('A', 'bitcrush')}
              className={`py-1 rounded text-[9px] font-bold border transition-all ${
                deckA.bitcrushActive
                  ? 'bg-cyan-500 text-black border-cyan-400'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              CRUSH
            </button>
          </div>

          {/* Channel A Level Fader */}
          <div className="flex flex-col items-center gap-1 mt-1 bg-zinc-900/80 p-2 rounded border border-zinc-800">
            <span className="text-[9px] font-mono text-zinc-400">CH A LEVEL</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={deckA.volume}
              onChange={(e) => onVolumeChange('A', parseFloat(e.target.value))}
              className="w-full h-3 accent-cyan-400 cursor-pointer"
              id="volume-fader-A"
            />
          </div>
        </div>

        {/* Channel B Strip */}
        <div className="flex flex-col gap-2.5 bg-zinc-950/80 p-2.5 rounded-lg border border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-rose-500">CH B</span>
            {/* GAIN Knob */}
            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono text-zinc-400">GAIN</span>
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.05"
                value={deckB.gain}
                onChange={(e) => onGainChange('B', parseFloat(e.target.value))}
                className="w-12 h-2 accent-rose-500 cursor-pointer"
                title="Channel B Trim / Gain"
              />
            </div>
          </div>

          {/* 3-Band EQ (HI, MID, LOW) */}
          <div className="flex flex-col gap-2">
            {/* HIGH EQ */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-300">HI</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={deckB.eqHigh}
                onChange={(e) => onEQChange('B', 'high', parseFloat(e.target.value))}
                className="w-24 h-2 accent-rose-500 cursor-pointer"
                title="High Frequencies"
              />
              <button
                onClick={() => onEQChange('B', 'high', 0.5)}
                className="text-[8px] font-mono text-zinc-400 hover:text-white px-1 bg-zinc-800 rounded border border-zinc-700/50"
              >
                0
              </button>
            </div>

            {/* MID EQ */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-300">MID</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={deckB.eqMid}
                onChange={(e) => onEQChange('B', 'mid', parseFloat(e.target.value))}
                className="w-24 h-2 accent-rose-500 cursor-pointer"
                title="Mid Frequencies"
              />
              <button
                onClick={() => onEQChange('B', 'mid', 0.5)}
                className="text-[8px] font-mono text-zinc-400 hover:text-white px-1 bg-zinc-800 rounded border border-zinc-700/50"
              >
                0
              </button>
            </div>

            {/* LOW EQ */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-zinc-300">LOW</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={deckB.eqLow}
                onChange={(e) => onEQChange('B', 'low', parseFloat(e.target.value))}
                className="w-24 h-2 accent-rose-500 cursor-pointer"
                title="Low Frequencies"
              />
              <button
                onClick={() => onEQChange('B', 'low', 0.5)}
                className="text-[8px] font-mono text-zinc-400 hover:text-white px-1 bg-zinc-800 rounded border border-zinc-700/50"
              >
                0
              </button>
            </div>
          </div>

          {/* Color Filter (HPF / LPF) */}
          <div className="flex flex-col gap-1 bg-zinc-900 p-1.5 rounded border border-zinc-800">
            <div className="flex items-center justify-between text-[9px] font-mono">
              <span className="text-zinc-400 font-bold">COLOR FILTER</span>
              <span className={deckB.filter < -0.05 ? 'text-amber-400 font-bold' : deckB.filter > 0.05 ? 'text-rose-500 font-bold' : 'text-zinc-500'}>
                {deckB.filter < -0.05 ? 'LPF' : deckB.filter > 0.05 ? 'HPF' : 'FLAT'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={deckB.filter}
                onChange={(e) => onFilterChange('B', parseFloat(e.target.value))}
                className="w-full h-2 accent-rose-500 cursor-pointer"
              />
              <button
                onClick={() => onFilterChange('B', 0)}
                className="text-[8px] font-mono text-zinc-400 bg-zinc-800 px-1 rounded hover:text-white border border-zinc-700/50"
              >
                CTR
              </button>
            </div>
          </div>

          {/* Channel B FX Toggles */}
          <div className="grid grid-cols-3 gap-1">
            <button
              onClick={() => onToggleFX('B', 'echo')}
              className={`py-1 rounded text-[9px] font-bold border transition-all ${
                deckB.echoActive
                  ? 'bg-rose-500 text-white border-rose-400'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              ECHO
            </button>
            <button
              onClick={() => onToggleFX('B', 'flanger')}
              className={`py-1 rounded text-[9px] font-bold border transition-all ${
                deckB.flangerActive
                  ? 'bg-rose-500 text-white border-rose-400'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              FLANG
            </button>
            <button
              onClick={() => onToggleFX('B', 'bitcrush')}
              className={`py-1 rounded text-[9px] font-bold border transition-all ${
                deckB.bitcrushActive
                  ? 'bg-rose-500 text-white border-rose-400'
                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              CRUSH
            </button>
          </div>

          {/* Channel B Level Fader */}
          <div className="flex flex-col items-center gap-1 mt-1 bg-zinc-900/80 p-2 rounded border border-zinc-800">
            <span className="text-[9px] font-mono text-zinc-400">CH B LEVEL</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={deckB.volume}
              onChange={(e) => onVolumeChange('B', parseFloat(e.target.value))}
              className="w-full h-3 accent-rose-500 cursor-pointer"
              id="volume-fader-B"
            />
          </div>
        </div>
      </div>

      {/* Crossfader Section with Curve Selection */}
      <div className="bg-zinc-950/90 p-3 rounded-lg border border-zinc-800 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[10px] font-mono">
          <span className="font-bold text-cyan-400">◄ DECK A</span>
          
          {/* Curve profile buttons */}
          <div className="flex items-center gap-1 bg-zinc-900 p-0.5 rounded border border-zinc-800">
            {(['smooth', 'scratch', 'equal'] as const).map((curve) => (
              <button
                key={curve}
                onClick={() => onCrossfaderCurveChange(curve)}
                className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase transition-all ${
                  crossfaderCurve === curve
                    ? 'bg-cyan-500 text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {curve}
              </button>
            ))}
          </div>

          <span className="font-bold text-rose-500">DECK B ►</span>
        </div>

        {/* Big Crossfader Slider */}
        <div className="relative py-1 flex items-center">
          <input
            type="range"
            min="-1"
            max="1"
            step="0.01"
            value={crossfader}
            onChange={(e) => onCrossfaderChange(parseFloat(e.target.value))}
            className="w-full h-5 accent-cyan-400 cursor-pointer bg-zinc-800 rounded-lg"
            id="master-crossfader"
          />
        </div>

        {/* Quick Snap Buttons (Full A, Center, Full B) */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => onCrossfaderChange(-1)}
            className="py-1 bg-zinc-800 hover:bg-zinc-700 text-cyan-400 text-[10px] font-bold rounded border border-zinc-700 active:scale-95 transition-all"
          >
            FULL A
          </button>
          <button
            onClick={() => onCrossfaderChange(0)}
            className="py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold rounded border border-zinc-700 active:scale-95 transition-all"
          >
            CENTER
          </button>
          <button
            onClick={() => onCrossfaderChange(1)}
            className="py-1 bg-zinc-800 hover:bg-zinc-700 text-rose-400 text-[10px] font-bold rounded border border-zinc-700 active:scale-95 transition-all"
          >
            FULL B
          </button>
        </div>
      </div>
    </div>
  );
};
