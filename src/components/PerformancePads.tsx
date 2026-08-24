import React, { useState } from 'react';
import { Sparkles, Repeat, Music2, Zap, Volume2 } from 'lucide-react';
import { PadMode, SamplerSound } from '../types';
import { SAMPLER_SOUNDS } from '../data/samples';
import { audioEngine } from '../audio/audioEngine';

interface PerformancePadsProps {
  activeDeck: 'A' | 'B';
  onSelectActiveDeck: (deck: 'A' | 'B') => void;
  onPlaySample: (soundId: string) => void;
  onTriggerCue: (deckId: 'A' | 'B', cueId: number) => void;
  onToggleLoop: (deckId: 'A' | 'B', beats: number) => void;
  onTriggerFXRoll: (deckId: 'A' | 'B', fxType: string) => void;
}

export const PerformancePads: React.FC<PerformancePadsProps> = ({
  activeDeck,
  onSelectActiveDeck,
  onPlaySample,
  onTriggerCue,
  onToggleLoop,
  onTriggerFXRoll,
}) => {
  const [padMode, setPadMode] = useState<PadMode>('sampler');
  const [activePad, setActivePad] = useState<number | null>(null);

  const triggerPad = (index: number) => {
    setActivePad(index);
    if (navigator.vibrate) navigator.vibrate(15);
    setTimeout(() => setActivePad(null), 150);

    if (padMode === 'sampler') {
      const sample = SAMPLER_SOUNDS[index];
      if (sample) {
        onPlaySample(sample.id);
      }
    } else if (padMode === 'cues') {
      onTriggerCue(activeDeck, index + 1);
    } else if (padMode === 'loops') {
      const beatValues = [0.125, 0.25, 0.5, 1, 2, 4, 8, 16];
      onToggleLoop(activeDeck, beatValues[index]);
    } else if (padMode === 'fx') {
      const fxRolls = ['echo_freeze', 'pitch_riser', 'bit_gate', 'filter_lpf', 'filter_hpf', 'flange_jet', 'vinyl_brake', 'strobe_roll'];
      onTriggerFXRoll(activeDeck, fxRolls[index]);
    }
  };

  const getPadContent = (index: number) => {
    if (padMode === 'sampler') {
      const s = SAMPLER_SOUNDS[index];
      return {
        title: s.name,
        sub: s.type.toUpperCase(),
        color: s.color,
      };
    } else if (padMode === 'cues') {
      const cueColors = ['#06b6d4', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6', '#14b8a6'];
      return {
        title: `HOT CUE ${index + 1}`,
        sub: `JUMP ${index + 1}`,
        color: cueColors[index % cueColors.length],
      };
    } else if (padMode === 'loops') {
      const loopLabels = ['1/8 BEAT', '1/4 BEAT', '1/2 BEAT', '1 BEAT', '2 BEATS', '4 BEATS', '8 BEATS', '16 BEATS'];
      return {
        title: loopLabels[index],
        sub: 'ROLL',
        color: '#f59e0b',
      };
    } else {
      const fxLabels = ['ECHO FREEZE', 'PITCH RISER', 'BIT GATE', 'LPF SWEEP', 'HPF SWEEP', 'FLANGER JET', 'VINYL BRAKE', 'STROBE ROLL'];
      return {
        title: fxLabels[index],
        sub: 'FX ROLL',
        color: '#a855f7',
      };
    }
  };

  return (
    <div
      className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-2xl select-none"
      id="performance-pads-panel"
    >
      {/* Pads Header & Mode Switcher */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
        {/* Active Deck Selector */}
        <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
          <button
            onClick={() => onSelectActiveDeck('A')}
            className={`px-2 py-1 rounded text-xs font-black transition-all ${
              activeDeck === 'A' ? 'bg-cyan-500 text-black shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            DECK A
          </button>
          <button
            onClick={() => onSelectActiveDeck('B')}
            className={`px-2 py-1 rounded text-xs font-black transition-all ${
              activeDeck === 'B' ? 'bg-rose-500 text-white shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            DECK B
          </button>
        </div>

        {/* 4 Mode Buttons */}
        <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
          {(['sampler', 'cues', 'loops', 'fx'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setPadMode(mode)}
              className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                padMode === mode
                  ? 'bg-zinc-700 text-white shadow border border-zinc-600'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* 8 RGB Drum / Performance Pads Grid */}
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 8 }).map((_, idx) => {
          const content = getPadContent(idx);
          const isPressed = activePad === idx;

          return (
            <button
              key={idx}
              onClick={() => triggerPad(idx)}
              className={`aspect-square rounded-xl p-1.5 flex flex-col items-center justify-center text-center transition-all duration-75 active:scale-90 shadow-md border relative overflow-hidden ${
                isPressed ? 'scale-95 brightness-125' : 'hover:brightness-110'
              }`}
              style={{
                backgroundColor: isPressed ? content.color : '#18181b',
                borderColor: content.color,
                boxShadow: isPressed ? `0 0 16px ${content.color}` : `0 2px 8px rgba(0,0,0,0.5)`,
              }}
              id={`pad-button-${idx}`}
            >
              {/* Pad LED indicator bar */}
              <div
                className="w-full h-1 rounded-full mb-1"
                style={{ backgroundColor: content.color }}
              />

              <span
                className={`text-[10px] sm:text-xs font-black leading-tight truncate w-full ${
                  isPressed ? 'text-black' : 'text-white'
                }`}
              >
                {content.title}
              </span>

              <span
                className={`text-[8px] font-bold uppercase mt-0.5 opacity-80 ${
                  isPressed ? 'text-black/80' : 'text-zinc-400'
                }`}
              >
                {content.sub}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
