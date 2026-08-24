import React, { useState } from 'react';
import { Play, Pause, Disc, Music, RotateCcw, Zap, Sliders, FolderOpen, Flame, Lock } from 'lucide-react';
import { DeckState, Track } from '../types';
import { JogWheel } from './JogWheel';
import { WaveformDisplay } from './WaveformDisplay';

interface DeckProps {
  deck: DeckState;
  otherDeckBpm: number;
  onPlayPause: () => void;
  onCueDown: () => void;
  onCueUp: () => void;
  onSync: () => void;
  onPitchChange: (pitchOffset: number) => void;
  onPitchRangeChange: (range: 8 | 16 | 50) => void;
  onKeyLockToggle: () => void;
  onSlipToggle: () => void;
  onScratchStart: () => void;
  onScratchMove: (velocity: number) => void;
  onScratchEnd: () => void;
  onNudge: (amount: number) => void;
  onSeek: (time: number) => void;
  onSetCue: (cueId: number) => void;
  onTriggerCue: (cueId: number) => void;
  onDeleteCue: (cueId: number) => void;
  onToggleLoop: (beats: number) => void;
  onOpenTrackBrowser: () => void;
  onUploadFile: (file: File) => void;
}

export const Deck: React.FC<DeckProps> = ({
  deck,
  otherDeckBpm,
  onPlayPause,
  onCueDown,
  onCueUp,
  onSync,
  onPitchChange,
  onPitchRangeChange,
  onKeyLockToggle,
  onSlipToggle,
  onScratchStart,
  onScratchMove,
  onScratchEnd,
  onNudge,
  onSeek,
  onSetCue,
  onTriggerCue,
  onDeleteCue,
  onToggleLoop,
  onOpenTrackBrowser,
  onUploadFile,
}) => {
  const [deleteMode, setDeleteMode] = useState(false);
  const color = deck.id === 'A' ? '#06b6d4' : '#f43f5e';
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadFile(e.target.files[0]);
    }
  };

  const calculatedBpm = (deck.track?.bpm || 128) * (1 + deck.pitchOffset / 100);

  return (
    <div
      className="flex-1 bg-neutral-900/95 border border-neutral-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-xl relative overflow-hidden select-none"
      id={`deck-container-${deck.id}`}
    >
      {/* Top Deck Accent Line */}
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{ backgroundColor: color }}
      />

      {/* Track Info & Load Bar */}
      <div className="flex items-center justify-between gap-2 bg-neutral-950/80 p-2 rounded-lg border border-neutral-800/80">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div
            className="w-7 h-7 rounded flex items-center justify-center font-black text-xs text-white shadow shrink-0"
            style={{ backgroundColor: deck.id === 'A' ? '#0284c7' : '#e11d48' }}
          >
            {deck.id}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-xs font-bold text-white truncate">
              {deck.track ? deck.track.title : 'No Track Loaded'}
            </h3>
            <p className="text-[10px] text-neutral-400 truncate">
              {deck.track ? `${deck.track.artist} • ${deck.track.genre}` : 'Select a track to start mixing'}
            </p>
          </div>
        </div>

        {/* Load & Upload Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onOpenTrackBrowser}
            className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 text-white text-[11px] font-bold rounded flex items-center gap-1 border border-neutral-700 active:scale-95 transition-transform"
            id={`btn-load-track-${deck.id}`}
          >
            <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
            <span>LIBRARY</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-1 bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 text-neutral-300 rounded border border-neutral-700 active:scale-95"
            title="Upload Audio/Video MP4, MP3"
            id={`btn-upload-${deck.id}`}
          >
            <Music className="w-3.5 h-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* BPM, Key, Pitch & Sync Row */}
      <div className="grid grid-cols-4 gap-1.5 bg-neutral-950/60 p-2 rounded-lg border border-neutral-800/60 text-center items-center">
        {/* BPM Counter */}
        <div className="flex flex-col">
          <span className="text-[9px] font-semibold text-neutral-400 uppercase">BPM</span>
          <span className="text-sm sm:text-base font-black font-mono text-white tracking-tight">
            {calculatedBpm.toFixed(1)}
          </span>
        </div>

        {/* Musical Key */}
        <div className="flex flex-col">
          <span className="text-[9px] font-semibold text-neutral-400 uppercase">KEY</span>
          <span className="text-xs font-bold font-mono text-cyan-300">
            {deck.track?.key || '8A'}
          </span>
        </div>

        {/* Tempo Sync */}
        <button
          onClick={onSync}
          className={`py-1.5 rounded font-black text-[10px] tracking-wider transition-all border active:scale-95 ${
            deck.syncActive
              ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_10px_#06b6d4]'
              : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
          }`}
          id={`btn-sync-${deck.id}`}
        >
          SYNC
        </button>

        {/* Master Key Lock */}
        <button
          onClick={onKeyLockToggle}
          className={`py-1.5 rounded font-bold text-[9px] flex items-center justify-center gap-0.5 border active:scale-95 ${
            deck.keyLock
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
              : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:bg-neutral-700'
          }`}
          title="Master Tempo / Key Lock"
          id={`btn-keylock-${deck.id}`}
        >
          <Lock className="w-2.5 h-2.5" /> KEY
        </button>
      </div>

      {/* Waveform Timeline */}
      <WaveformDisplay
        deckId={deck.id}
        currentTime={deck.currentTime}
        duration={deck.duration}
        waveformData={deck.track?.waveformData}
        color={color}
        cues={deck.cues}
        loopActive={deck.loopActive}
        loopStart={deck.loopStart}
        loopEnd={deck.loopEnd}
        onSeek={onSeek}
      />

      {/* Main Jog Wheel & Pitch Control Section */}
      <div className="flex items-center justify-between gap-3 my-0.5">
        {/* Left Side: Pitch Slider */}
        <div className="flex flex-col items-center gap-1 bg-neutral-950/80 p-2 rounded-lg border border-neutral-800/80">
          <div className="flex items-center justify-between w-full text-[9px] font-mono text-neutral-400">
            <span>PITCH</span>
            <button
              onClick={() => {
                const nextRange = deck.pitchRange === 8 ? 16 : deck.pitchRange === 16 ? 50 : 8;
                onPitchRangeChange(nextRange);
              }}
              className="text-[8px] font-bold px-1 bg-neutral-800 rounded text-cyan-400"
            >
              ±{deck.pitchRange}%
            </button>
          </div>

          {/* Pitch Slider Track */}
          <div className="relative flex items-center justify-center py-1">
            <input
              type="range"
              min={-deck.pitchRange}
              max={deck.pitchRange}
              step={0.1}
              value={deck.pitchOffset}
              onChange={(e) => onPitchChange(parseFloat(e.target.value))}
              className="h-28 w-4 accent-cyan-400 appearance-none bg-neutral-800 rounded-lg cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
              id={`pitch-fader-${deck.id}`}
            />
          </div>

          <button
            onClick={() => onPitchChange(0)}
            className="text-[8px] font-bold text-neutral-400 hover:text-white px-1 py-0.5 bg-neutral-800 rounded active:scale-95"
            title="Reset Pitch to 0%"
          >
            {deck.pitchOffset > 0 ? `+${deck.pitchOffset.toFixed(1)}%` : `${deck.pitchOffset.toFixed(1)}%`}
          </button>
        </div>

        {/* Center: Turntable Jog Wheel */}
        <div className="flex-1 flex justify-center">
          <JogWheel
            deckId={deck.id}
            isPlaying={deck.isPlaying}
            bpm={calculatedBpm}
            color={color}
            slipMode={deck.slipMode}
            onScratchStart={onScratchStart}
            onScratchMove={onScratchMove}
            onScratchEnd={onScratchEnd}
            onNudge={onNudge}
            trackTitle={deck.track?.title}
          />
        </div>
      </div>

      {/* Pioneer DJ CDJ Transport Controls: PLAY/PAUSE, CUE, SLIP */}
      <div className="grid grid-cols-3 gap-2">
        {/* CUE Button */}
        <button
          onMouseDown={onCueDown}
          onMouseUp={onCueUp}
          onTouchStart={onCueDown}
          onTouchEnd={onCueUp}
          className={`py-3 rounded-lg font-black text-sm tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 ${
            deck.activeCue !== null || deck.currentTime === 0
              ? 'bg-amber-500 text-black border border-amber-400 shadow-[0_0_12px_#f59e0b]'
              : 'bg-neutral-800 hover:bg-neutral-700 text-amber-400 border border-amber-500/40'
          }`}
          id={`btn-cue-${deck.id}`}
        >
          CUE
        </button>

        {/* PLAY / PAUSE Button */}
        <button
          onClick={onPlayPause}
          className={`py-3 rounded-lg font-black text-sm tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 ${
            deck.isPlaying
              ? 'bg-emerald-500 text-black border border-emerald-400 shadow-[0_0_15px_#10b981]'
              : 'bg-neutral-800 hover:bg-neutral-700 text-emerald-400 border border-emerald-500/40'
          }`}
          id={`btn-play-pause-${deck.id}`}
        >
          {deck.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
          {deck.isPlaying ? 'PAUSE' : 'PLAY'}
        </button>

        {/* SLIP Mode Toggle */}
        <button
          onClick={onSlipToggle}
          className={`py-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1 border active:scale-95 transition-all ${
            deck.slipMode
              ? 'bg-violet-600 text-white border-violet-400 shadow-[0_0_10px_#8b5cf6]'
              : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-400 border-neutral-700'
          }`}
          id={`btn-slip-${deck.id}`}
        >
          <Zap className="w-3.5 h-3.5" />
          SLIP
        </button>
      </div>

      {/* Hot Cues Bar (1-4) */}
      <div className="bg-neutral-950/80 p-2 rounded-lg border border-neutral-800/80 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold text-neutral-400">
          <span>HOT CUES</span>
          <button
            onClick={() => setDeleteMode(!deleteMode)}
            className={`px-1.5 py-0.5 rounded text-[9px] ${
              deleteMode ? 'bg-red-500 text-white font-bold' : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            {deleteMode ? 'TAP CUE TO DELETE' : 'DEL CUE'}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((cueNum) => {
            const cue = deck.cues.find((c) => c.id === cueNum);
            const isSet = !!cue;

            return (
              <button
                key={cueNum}
                onClick={() => {
                  if (deleteMode && isSet) {
                    onDeleteCue(cueNum);
                    setDeleteMode(false);
                  } else if (isSet) {
                    onTriggerCue(cueNum);
                  } else {
                    onSetCue(cueNum);
                  }
                  if (navigator.vibrate) navigator.vibrate(10);
                }}
                className={`py-2 rounded font-bold text-xs transition-all active:scale-95 border flex flex-col items-center justify-center ${
                  isSet
                    ? 'bg-neutral-800 text-white border-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                    : 'bg-neutral-900/60 text-neutral-500 border-neutral-800 hover:border-neutral-700'
                }`}
                style={isSet ? { borderColor: cue?.color } : {}}
                id={`btn-cue-pad-${deck.id}-${cueNum}`}
              >
                <span>CUE {cueNum}</span>
                <span className="text-[8px] font-mono opacity-80">
                  {isSet ? `${cue?.time.toFixed(1)}s` : 'EMPTY'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Auto Beat Loops (1/2, 1, 2, 4 beats) */}
      <div className="bg-neutral-950/80 p-2 rounded-lg border border-neutral-800/80 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold text-neutral-400">
          <span>BEAT LOOPS</span>
          {deck.loopActive && (
            <span className="text-[9px] font-bold text-amber-400 animate-pulse">
              ACTIVE LOOP: {deck.loopLengthBeats} BEAT
            </span>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[0.5, 1, 2, 4].map((beats) => {
            const isActive = deck.loopActive && deck.loopLengthBeats === beats;
            return (
              <button
                key={beats}
                onClick={() => {
                  onToggleLoop(beats);
                  if (navigator.vibrate) navigator.vibrate(12);
                }}
                className={`py-1.5 rounded font-black text-[11px] transition-all active:scale-95 border ${
                  isActive
                    ? 'bg-amber-500 text-black border-amber-300 shadow-[0_0_10px_#f59e0b]'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700'
                }`}
                id={`btn-loop-${deck.id}-${beats}`}
              >
                {beats === 0.5 ? '1/2' : `${beats}`}B
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
