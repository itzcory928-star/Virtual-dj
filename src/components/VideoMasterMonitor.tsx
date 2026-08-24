import React, { useRef, useEffect, useState } from 'react';
import { Maximize2, Minimize2, Video, Sparkles, Wand2, Eye, ShieldAlert } from 'lucide-react';
import { VideoTransitionMode, VideoFXState } from '../types';
import { videoCompositor } from '../video/videoCompositor';

interface VideoMasterMonitorProps {
  transitionMode: VideoTransitionMode;
  videoFX: VideoFXState;
  onTransitionModeChange: (mode: VideoTransitionMode) => void;
  onToggleVideoFX: (fxKey: keyof VideoFXState) => void;
  deckAPreset: string;
  deckBPreset: string;
  deckABpm: number;
  deckBBpm: number;
  crossfader: number;
}

export const VideoMasterMonitor: React.FC<VideoMasterMonitorProps> = ({
  transitionMode,
  videoFX,
  onTransitionModeChange,
  onToggleVideoFX,
  deckAPreset,
  deckBPreset,
  deckABpm,
  deckBBpm,
  crossfader,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [strobeHolding, setStrobeHolding] = useState(false);

  useEffect(() => {
    if (canvasRef.current) {
      videoCompositor.setMasterCanvas(canvasRef.current);
    }
  }, []);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const transitions: Array<{ id: VideoTransitionMode; label: string }> = [
    { id: 'crossfade', label: 'CROSSFADE' },
    { id: 'wipe_left', label: 'WIPE L' },
    { id: 'wipe_right', label: 'WIPE R' },
    { id: 'iris_circle', label: 'IRIS' },
    { id: 'glitch_rgb', label: 'GLITCH' },
    { id: 'luma_add', label: 'LUMA ADD' },
    { id: 'pip_deck_b', label: 'PIP B' },
    { id: 'split_vertical', label: 'SPLIT' },
    { id: 'kaleidoscope', label: 'KALEIDO' },
    { id: 'strobe_blend', label: 'STROBE BLEND' },
  ];

  return (
    <div
      ref={containerRef}
      className={`flex flex-col bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl ${
        isFullscreen ? 'fixed inset-0 z-50 p-4' : 'w-full'
      }`}
      id="video-master-monitor"
    >
      {/* Monitor Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900/90 border-b border-zinc-800 text-xs">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-cyan-400 font-black">
            <Video className="w-3.5 h-3.5 animate-pulse" />
            <span className="tracking-wider">VIDEO MASTER OUTPUT (60 FPS)</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/40">
            COMPOSITOR ACTIVE
          </span>
        </div>

        {/* Deck Badges & Fullscreen */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono">
            <span className="text-cyan-400 font-bold">
              DECK A: {deckAPreset.toUpperCase()} ({Math.round(deckABpm)} BPM)
            </span>
            <span className="text-zinc-500">•</span>
            <span className="text-rose-400 font-bold">
              DECK B: {deckBPreset.toUpperCase()} ({Math.round(deckBBpm)} BPM)
            </span>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 active:scale-95 transition-transform"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Video'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main 16:9 Canvas Screen */}
      <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full object-contain"
          id="master-video-canvas"
        />

        {/* HUD Crossfader Bar on top of screen */}
        <div className="absolute top-2 left-3 right-3 flex items-center justify-between pointer-events-none text-[10px] font-mono text-white/80 drop-shadow">
          <span className="bg-black/60 px-1.5 py-0.5 rounded font-bold text-cyan-400 border border-zinc-800/60">
            A: {Math.round((1 - (crossfader + 1) / 2) * 100)}%
          </span>
          <span className="bg-black/60 px-2 py-0.5 rounded font-bold text-zinc-200 border border-zinc-800/60">
            TRANS: {transitionMode.toUpperCase().replace('_', ' ')}
          </span>
          <span className="bg-black/60 px-1.5 py-0.5 rounded font-bold text-rose-400 border border-zinc-800/60">
            B: {Math.round(((crossfader + 1) / 2) * 100)}%
          </span>
        </div>
      </div>

      {/* Video Transitions Selector Bar */}
      <div className="p-2 bg-zinc-900/90 border-t border-zinc-800 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400">
          <span>VIDEO TRANSITION STYLES</span>
          <span className="font-mono text-cyan-400">SELECT BLEND MODE</span>
        </div>

        <div className="grid grid-cols-5 gap-1 sm:flex sm:flex-wrap">
          {transitions.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                onTransitionModeChange(t.id);
                if (navigator.vibrate) navigator.vibrate(10);
              }}
              className={`py-1.5 px-2 rounded text-[9px] font-bold transition-all active:scale-95 border truncate ${
                transitionMode === t.id
                  ? 'bg-cyan-500 text-black border-cyan-300 shadow-[0_0_8px_#06b6d4]'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
              }`}
              id={`btn-trans-${t.id}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Live Master Video FX Toggles */}
        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 shrink-0">VIDEO FX:</span>
          
          <div className="flex items-center gap-1.5 overflow-x-auto w-full pb-0.5">
            {/* Hold Strobe */}
            <button
              onMouseDown={() => onToggleVideoFX('strobe')}
              onMouseUp={() => onToggleVideoFX('strobe')}
              onTouchStart={() => onToggleVideoFX('strobe')}
              onTouchEnd={() => onToggleVideoFX('strobe')}
              className={`px-2.5 py-1 rounded text-[10px] font-black border transition-all active:scale-95 shrink-0 ${
                videoFX.strobe
                  ? 'bg-white text-black border-white shadow-[0_0_12px_#ffffff]'
                  : 'bg-zinc-800 text-white border-zinc-700'
              }`}
            >
              ⚡ STROBE
            </button>

            {/* Invert */}
            <button
              onClick={() => onToggleVideoFX('invert')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all active:scale-95 shrink-0 ${
                videoFX.invert
                  ? 'bg-purple-500 text-white border-purple-300'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700'
              }`}
            >
              INVERT
            </button>

            {/* Glitch */}
            <button
              onClick={() => onToggleVideoFX('glitch')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all active:scale-95 shrink-0 ${
                videoFX.glitch
                  ? 'bg-rose-500 text-white border-rose-300'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700'
              }`}
            >
              GLITCH
            </button>

            {/* Scanlines */}
            <button
              onClick={() => onToggleVideoFX('scanlines')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all active:scale-95 shrink-0 ${
                videoFX.scanlines
                  ? 'bg-amber-500 text-black border-amber-300'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700'
              }`}
            >
              CRT SCAN
            </button>

            {/* Audio Reactive */}
            <button
              onClick={() => onToggleVideoFX('audioReactive')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all active:scale-95 shrink-0 ${
                videoFX.audioReactive
                  ? 'bg-emerald-500 text-black border-emerald-300'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700'
              }`}
            >
              AUDIO PULSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
