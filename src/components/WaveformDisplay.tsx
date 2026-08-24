import React, { useRef } from 'react';
import { Play, Pause } from 'lucide-react';

interface WaveformDisplayProps {
  deckId: 'A' | 'B';
  currentTime: number;
  duration: number;
  waveformData?: number[];
  color: string;
  cues: Array<{ id: number; time: number; label: string; color: string }>;
  loopActive: boolean;
  loopStart: number;
  loopEnd: number;
  onSeek: (time: number) => void;
}

export const WaveformDisplay: React.FC<WaveformDisplayProps> = ({
  deckId,
  currentTime,
  duration,
  waveformData,
  color,
  cues,
  loopActive,
  loopStart,
  loopEnd,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m}:${s < 10 ? '0' : ''}${s}.${ms}`;
  };

  const progress = duration > 0 ? currentTime / duration : 0;
  const remaining = Math.max(0, duration - currentTime);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || duration <= 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(ratio * duration);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  // Generate synthetic wave bars if none provided
  const bars = waveformData || Array.from({ length: 48 }, (_, i) => 0.3 + 0.6 * Math.sin(i * 0.4) ** 2);

  return (
    <div className="w-full bg-zinc-950/90 border border-zinc-800 rounded-lg p-2 flex flex-col gap-1 select-none" id={`waveform-card-${deckId}`}>
      {/* Top Time and Position Bar */}
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="font-bold" style={{ color }}>
          {formatTime(currentTime)}
        </span>
        <span className="text-zinc-400 font-bold">
          -{formatTime(remaining)}
        </span>
      </div>

      {/* Waveform Bar Track */}
      <div
        ref={containerRef}
        onClick={handleClick}
        className="relative w-full h-12 bg-zinc-900/90 rounded border border-zinc-800/80 cursor-pointer overflow-hidden flex items-center px-1"
        id={`waveform-track-${deckId}`}
      >
        {/* Loop Region Overlay */}
        {loopActive && duration > 0 && (
          <div
            className="absolute top-0 bottom-0 bg-amber-500/20 border-x-2 border-amber-400 pointer-events-none z-10"
            style={{
              left: `${(loopStart / duration) * 100}%`,
              width: `${((loopEnd - loopStart) / duration) * 100}%`,
            }}
          />
        )}

        {/* Waveform Bars */}
        <div className="w-full h-full flex items-center justify-between gap-[2px]">
          {bars.map((heightNorm, i) => {
            const barPos = i / bars.length;
            const isPlayed = barPos <= progress;

            return (
              <div
                key={i}
                className="flex-1 rounded-sm transition-all duration-75"
                style={{
                  height: `${Math.max(15, heightNorm * 100)}%`,
                  backgroundColor: isPlayed ? color : '#3f3f46',
                  opacity: isPlayed ? 1.0 : 0.4,
                  boxShadow: isPlayed ? `0 0 6px ${color}88` : 'none',
                }}
              />
            );
          })}
        </div>

        {/* Hot Cue Markers on Waveform */}
        {cues.map((cue) => {
          if (duration <= 0) return null;
          const cueLeft = (cue.time / duration) * 100;
          return (
            <div
              key={cue.id}
              className="absolute top-0 bottom-0 flex flex-col items-center pointer-events-none z-20"
              style={{ left: `${cueLeft}%` }}
            >
              <div
                className="w-2.5 h-3 text-[7px] font-black text-black flex items-center justify-center rounded-b shadow"
                style={{ backgroundColor: cue.color }}
              >
                {cue.id}
              </div>
              <div className="w-[1.5px] flex-1" style={{ backgroundColor: cue.color }} />
            </div>
          );
        })}

        {/* Playhead Needle */}
        <div
          className="absolute top-0 bottom-0 w-[2px] bg-white shadow-[0_0_8px_#ffffff] pointer-events-none z-30 flex flex-col items-center"
          style={{ left: `${progress * 100}%` }}
        >
          <div className="w-2 h-2 -mt-0.5 bg-white rotate-45" />
        </div>
      </div>
    </div>
  );
};
