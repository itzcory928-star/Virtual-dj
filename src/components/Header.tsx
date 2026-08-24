import React from 'react';
import { Disc, Video, Mic, MicOff, Circle, Square, Volume2, Sparkles, Smartphone, Layers, Sliders, Radio, Music } from 'lucide-react';
import { MobileTab } from '../types';

interface HeaderProps {
  currentTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  masterVolume: number;
  onMasterVolumeChange: (vol: number) => void;
  isRecording: boolean;
  recordingSeconds: number;
  onToggleRecording: () => void;
  isMicActive: boolean;
  onToggleMic: () => void;
  isAutoMixing: boolean;
  onTriggerAutoMix: () => void;
  hapticsEnabled: boolean;
  onToggleHaptics: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onTabChange,
  masterVolume,
  onMasterVolumeChange,
  isRecording,
  recordingSeconds,
  onToggleRecording,
  isMicActive,
  onToggleMic,
  isAutoMixing,
  onTriggerAutoMix,
  hapticsEnabled,
  onToggleHaptics,
}) => {
  const formatSecs = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const tabs: Array<{ id: MobileTab; label: string; icon: React.ReactNode }> = [
    { id: 'dual', label: 'DUAL', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'deckA', label: 'DECK A', icon: <Disc className="w-3.5 h-3.5 text-cyan-400" /> },
    { id: 'deckB', label: 'DECK B', icon: <Disc className="w-3.5 h-3.5 text-rose-500" /> },
    { id: 'mixer', label: 'MIXER', icon: <Sliders className="w-3.5 h-3.5 text-amber-400" /> },
    { id: 'video', label: 'VIDEO', icon: <Video className="w-3.5 h-3.5 text-emerald-400" /> },
    { id: 'pads', label: 'PADS', icon: <Sparkles className="w-3.5 h-3.5 text-purple-400" /> },
  ];

  return (
    <header className="bg-neutral-950 border-b border-neutral-800 p-2.5 flex flex-col gap-2 shadow-lg sticky top-0 z-40" id="main-dj-header">
      {/* Top Main Bar */}
      <div className="flex items-center justify-between gap-2">
        {/* Brand & Status */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 via-purple-600 to-rose-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Disc className="w-5 h-5 text-white animate-spin [animation-duration:8s]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-xs sm:text-sm font-black tracking-wider text-white">
                VIRTUAL DJ <span className="text-cyan-400">PRO</span>
              </h1>
              <span className="text-[9px] px-1 bg-neutral-800 text-neutral-400 rounded font-mono font-bold border border-neutral-700">
                PHONE V3.5
              </span>
            </div>
            <p className="text-[9px] text-neutral-400 font-medium">Video & Audio Mixer</p>
          </div>
        </div>

        {/* Global Controls: AutoMix, Mic, Record, Master Vol */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* AI Auto-Mix Transition */}
          <button
            onClick={onTriggerAutoMix}
            className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-black flex items-center gap-1 border transition-all active:scale-95 ${
              isAutoMixing
                ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-black border-amber-300 animate-pulse shadow-[0_0_12px_#f59e0b]'
                : 'bg-neutral-900 hover:bg-neutral-800 text-amber-300 border-amber-500/40'
            }`}
            title="Auto-Mix Smart Beatmatched Transition"
            id="btn-automix"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">AUTO-MIX</span>
          </button>

          {/* Mic Talkover */}
          <button
            onClick={onToggleMic}
            className={`p-1.5 sm:px-2 sm:py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border transition-all active:scale-95 ${
              isMicActive
                ? 'bg-emerald-500 text-black border-emerald-300 shadow-[0_0_10px_#10b981]'
                : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-neutral-700'
            }`}
            title={isMicActive ? 'Turn Off Mic Talkover' : 'Turn On Mic Talkover'}
            id="btn-mic-toggle"
          >
            {isMicActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">MIC</span>
          </button>

          {/* Master Video & Audio Record */}
          <button
            onClick={onToggleRecording}
            className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-black flex items-center gap-1.5 border transition-all active:scale-95 ${
              isRecording
                ? 'bg-red-600 text-white border-red-400 shadow-[0_0_14px_#ef4444] animate-pulse'
                : 'bg-neutral-900 hover:bg-neutral-800 text-red-400 border-red-500/40'
            }`}
            id="btn-record-mix"
          >
            {isRecording ? <Square className="w-3 h-3 fill-current" /> : <Circle className="w-3 h-3 fill-current" />}
            <span>{isRecording ? `REC ${formatSecs(recordingSeconds)}` : 'REC MIX'}</span>
          </button>

          {/* Master Volume */}
          <div className="hidden sm:flex items-center gap-1 bg-neutral-900 px-2 py-1 rounded-lg border border-neutral-800">
            <Volume2 className="w-3.5 h-3.5 text-neutral-400" />
            <input
              type="range"
              min="0"
              max="1.2"
              step="0.05"
              value={masterVolume}
              onChange={(e) => onMasterVolumeChange(parseFloat(e.target.value))}
              className="w-16 h-2 accent-cyan-400 cursor-pointer"
              title="Master Output Volume"
            />
          </div>
        </div>
      </div>

      {/* Mobile Tab Navigation Bar */}
      <nav className="flex items-center justify-between gap-1 overflow-x-auto pb-0.5" id="mobile-nav-tabs">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                onTabChange(tab.id);
                if (navigator.vibrate) navigator.vibrate(10);
              }}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all active:scale-95 border ${
                isActive
                  ? 'bg-neutral-800 text-white border-neutral-600 shadow-inner'
                  : 'bg-neutral-950 text-neutral-400 border-neutral-850 hover:bg-neutral-900'
              }`}
              id={`nav-tab-${tab.id}`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
