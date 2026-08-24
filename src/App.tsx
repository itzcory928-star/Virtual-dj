import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DeckState, Track, VideoTransitionMode, VideoFXState, MobileTab } from './types';
import { INITIAL_TRACKS } from './data/tracks';
import { audioEngine } from './audio/audioEngine';
import { videoCompositor } from './video/videoCompositor';
import { Header } from './components/Header';
import { VideoMasterMonitor } from './components/VideoMasterMonitor';
import { Deck } from './components/Deck';
import { CenterMixer } from './components/CenterMixer';
import { PerformancePads } from './components/PerformancePads';
import { TrackBrowserModal } from './components/TrackBrowserModal';
import { RecordingModal } from './components/RecordingModal';

export default function App() {
  // Mobile Tab view
  const [currentTab, setCurrentTab] = useState<MobileTab>('dual');
  const [activePadDeck, setActivePadDeck] = useState<'A' | 'B'>('A');

  // Master States
  const [masterVolume, setMasterVolume] = useState(1.0);
  const [crossfader, setCrossfader] = useState(0); // -1 to +1
  const [crossfaderCurve, setCrossfaderCurve] = useState<'smooth' | 'scratch' | 'equal'>('smooth');
  const [masterVU, setMasterVU] = useState(0);

  // Video State
  const [transitionMode, setTransitionMode] = useState<VideoTransitionMode>('crossfade');
  const [videoFX, setVideoFX] = useState<VideoFXState>({
    strobe: false,
    invert: false,
    glitch: false,
    kaleidoscope: false,
    scanlines: false,
    rgbSplit: 0,
    mirror: false,
    solarize: false,
    audioReactive: true,
  });

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
  const recordingTimerRef = useRef<number | null>(null);

  // Mic Talkover
  const [isMicActive, setIsMicActive] = useState(false);

  // Auto Mix State
  const [isAutoMixing, setIsAutoMixing] = useState(false);

  // Modals
  const [isTrackBrowserOpen, setIsTrackBrowserOpen] = useState(false);
  const [targetDeckForTrack, setTargetDeckForTrack] = useState<'A' | 'B'>('A');

  // Haptics Setting
  const [hapticsEnabled, setHapticsEnabled] = useState(true);

  // Deck A State
  const [deckA, setDeckA] = useState<DeckState>({
    id: 'A',
    track: INITIAL_TRACKS[0],
    isPlaying: false,
    isPaused: false,
    currentTime: 0,
    duration: INITIAL_TRACKS[0].duration,
    playbackRate: 1.0,
    pitchOffset: 0,
    pitchRange: 8,
    keyLock: false,
    bpm: INITIAL_TRACKS[0].bpm,
    syncActive: false,
    isScratching: false,
    slipMode: false,
    slipPosition: 0,
    eqHigh: 0.5,
    eqMid: 0.5,
    eqLow: 0.5,
    filter: 0,
    gain: 1.0,
    volume: 0.9,
    echoActive: false,
    echoFeedback: 0.4,
    flangerActive: false,
    reverbActive: false,
    bitcrushActive: false,
    rollActive: null,
    cues: [
      { id: 1, time: 0, label: 'START', color: '#06b6d4' },
      { id: 2, time: 15.0, label: 'DROP', color: '#f43f5e' },
      { id: 3, time: 45.0, label: 'BREAK', color: '#10b981' },
      { id: 4, time: 75.0, label: 'OUTRO', color: '#f59e0b' },
    ],
    activeCue: 1,
    loopActive: false,
    loopStart: 0,
    loopEnd: 0,
    loopLengthBeats: 4,
    vuLevel: 0,
  });

  // Deck B State
  const [deckB, setDeckB] = useState<DeckState>({
    id: 'B',
    track: INITIAL_TRACKS[1],
    isPlaying: false,
    isPaused: false,
    currentTime: 0,
    duration: INITIAL_TRACKS[1].duration,
    playbackRate: 1.0,
    pitchOffset: 0,
    pitchRange: 8,
    keyLock: false,
    bpm: INITIAL_TRACKS[1].bpm,
    syncActive: false,
    isScratching: false,
    slipMode: false,
    slipPosition: 0,
    eqHigh: 0.5,
    eqMid: 0.5,
    eqLow: 0.5,
    filter: 0,
    gain: 1.0,
    volume: 0.9,
    echoActive: false,
    echoFeedback: 0.4,
    flangerActive: false,
    reverbActive: false,
    bitcrushActive: false,
    rollActive: null,
    cues: [
      { id: 1, time: 0, label: 'START', color: '#f43f5e' },
      { id: 2, time: 13.7, label: 'DROP', color: '#06b6d4' },
      { id: 3, time: 41.1, label: 'BREAK', color: '#8b5cf6' },
      { id: 4, time: 68.5, label: 'OUTRO', color: '#f59e0b' },
    ],
    activeCue: 1,
    loopActive: false,
    loopStart: 0,
    loopEnd: 0,
    loopLengthBeats: 4,
    vuLevel: 0,
  });

  // References for live state passing in animation frame
  const deckARef = useRef(deckA);
  deckARef.current = deckA;
  const deckBRef = useRef(deckB);
  deckBRef.current = deckB;
  const crossfaderRef = useRef(crossfader);
  crossfaderRef.current = crossfader;
  const transitionModeRef = useRef(transitionMode);
  transitionModeRef.current = transitionMode;
  const videoFXRef = useRef(videoFX);
  videoFXRef.current = videoFX;
  const masterVURef = useRef(masterVU);
  masterVURef.current = masterVU;

  // Initialize Web Audio Engine & Presets on First Interaction / Mount
  useEffect(() => {
    const handleFirstUserTouch = () => {
      audioEngine.init();
      audioEngine.resume();
      window.removeEventListener('click', handleFirstUserTouch);
      window.removeEventListener('touchstart', handleFirstUserTouch);
    };

    window.addEventListener('click', handleFirstUserTouch);
    window.addEventListener('touchstart', handleFirstUserTouch);

    // Start video compositor loop
    videoCompositor.startRenderLoop(
      () => ({
        isPlaying: deckARef.current.isPlaying,
        preset: deckARef.current.track?.visualPreset || 'cyberpunk',
        bpm: deckARef.current.bpm * (1 + deckARef.current.pitchOffset / 100),
        time: deckARef.current.currentTime,
        vu: deckARef.current.vuLevel,
        isScratching: deckARef.current.isScratching,
      }),
      () => ({
        isPlaying: deckBRef.current.isPlaying,
        preset: deckBRef.current.track?.visualPreset || 'dubstep_tunnel',
        bpm: deckBRef.current.bpm * (1 + deckBRef.current.pitchOffset / 100),
        time: deckBRef.current.currentTime,
        vu: deckBRef.current.vuLevel,
        isScratching: deckBRef.current.isScratching,
      }),
      () => ({
        crossfader: crossfaderRef.current,
        transitionMode: transitionModeRef.current,
        videoFX: videoFXRef.current,
        masterVU: masterVURef.current,
      })
    );

    // VU and playback position update interval
    const updateInterval = window.setInterval(() => {
      // Update Deck A time and VU
      const curTimeA = audioEngine.deckA.currentTime;
      const vuA = audioEngine.deckA.getVU();
      setDeckA((prev) => ({
        ...prev,
        currentTime: curTimeA,
        vuLevel: vuA,
      }));

      // Update Deck B time and VU
      const curTimeB = audioEngine.deckB.currentTime;
      const vuB = audioEngine.deckB.getVU();
      setDeckB((prev) => ({
        ...prev,
        currentTime: curTimeB,
        vuLevel: vuB,
      }));

      // Update Master VU
      const mVu = audioEngine.getMasterVU();
      setMasterVU(mVu);
    }, 60);

    return () => {
      window.clearInterval(updateInterval);
      videoCompositor.stopRenderLoop();
      window.removeEventListener('click', handleFirstUserTouch);
      window.removeEventListener('touchstart', handleFirstUserTouch);
    };
  }, []);

  // --- Deck Transport Controls ---
  const handlePlayPause = (deckId: 'A' | 'B') => {
    audioEngine.init();
    audioEngine.resume();

    if (deckId === 'A') {
      if (deckA.isPlaying) {
        audioEngine.deckA.pause();
        setDeckA((prev) => ({ ...prev, isPlaying: false }));
      } else {
        audioEngine.deckA.play(deckA.currentTime);
        setDeckA((prev) => ({ ...prev, isPlaying: true }));
      }
    } else {
      if (deckB.isPlaying) {
        audioEngine.deckB.pause();
        setDeckB((prev) => ({ ...prev, isPlaying: false }));
      } else {
        audioEngine.deckB.play(deckB.currentTime);
        setDeckB((prev) => ({ ...prev, isPlaying: true }));
      }
    }
  };

  const handleCueDown = (deckId: 'A' | 'B') => {
    audioEngine.init();
    audioEngine.resume();

    if (deckId === 'A') {
      const cueTime = deckA.cues.find((c) => c.id === (deckA.activeCue || 1))?.time || 0;
      audioEngine.deckA.seek(cueTime);
      audioEngine.deckA.play(cueTime);
      setDeckA((prev) => ({ ...prev, currentTime: cueTime, isPlaying: true }));
    } else {
      const cueTime = deckB.cues.find((c) => c.id === (deckB.activeCue || 1))?.time || 0;
      audioEngine.deckB.seek(cueTime);
      audioEngine.deckB.play(cueTime);
      setDeckB((prev) => ({ ...prev, currentTime: cueTime, isPlaying: true }));
    }
  };

  const handleCueUp = (deckId: 'A' | 'B') => {
    if (deckId === 'A') {
      const cueTime = deckA.cues.find((c) => c.id === (deckA.activeCue || 1))?.time || 0;
      audioEngine.deckA.pause();
      audioEngine.deckA.seek(cueTime);
      setDeckA((prev) => ({ ...prev, currentTime: cueTime, isPlaying: false }));
    } else {
      const cueTime = deckB.cues.find((c) => c.id === (deckB.activeCue || 1))?.time || 0;
      audioEngine.deckB.pause();
      audioEngine.deckB.seek(cueTime);
      setDeckB((prev) => ({ ...prev, currentTime: cueTime, isPlaying: false }));
    }
  };

  const handleSync = (deckId: 'A' | 'B') => {
    if (deckId === 'A') {
      const targetBpm = deckB.bpm * (1 + deckB.pitchOffset / 100);
      const neededOffset = ((targetBpm / deckA.bpm) - 1) * 100;
      handlePitchChange('A', neededOffset);
      setDeckA((prev) => ({ ...prev, syncActive: true }));
    } else {
      const targetBpm = deckA.bpm * (1 + deckA.pitchOffset / 100);
      const neededOffset = ((targetBpm / deckB.bpm) - 1) * 100;
      handlePitchChange('B', neededOffset);
      setDeckB((prev) => ({ ...prev, syncActive: true }));
    }
  };

  const handlePitchChange = (deckId: 'A' | 'B', offset: number) => {
    const rate = 1 + offset / 100;
    if (deckId === 'A') {
      audioEngine.deckA.setPlaybackRate(rate);
      setDeckA((prev) => ({ ...prev, pitchOffset: offset, playbackRate: rate }));
    } else {
      audioEngine.deckB.setPlaybackRate(rate);
      setDeckB((prev) => ({ ...prev, pitchOffset: offset, playbackRate: rate }));
    }
  };

  const handlePitchRangeChange = (deckId: 'A' | 'B', range: 8 | 16 | 50) => {
    if (deckId === 'A') {
      setDeckA((prev) => ({ ...prev, pitchRange: range }));
    } else {
      setDeckB((prev) => ({ ...prev, pitchRange: range }));
    }
  };

  const handleKeyLockToggle = (deckId: 'A' | 'B') => {
    if (deckId === 'A') {
      setDeckA((prev) => ({ ...prev, keyLock: !prev.keyLock }));
    } else {
      setDeckB((prev) => ({ ...prev, keyLock: !prev.keyLock }));
    }
  };

  const handleSlipToggle = (deckId: 'A' | 'B') => {
    if (deckId === 'A') {
      setDeckA((prev) => ({ ...prev, slipMode: !prev.slipMode }));
    } else {
      setDeckB((prev) => ({ ...prev, slipMode: !prev.slipMode }));
    }
  };

  // --- Vinyl Scratching Handlers ---
  const handleScratchStart = (deckId: 'A' | 'B') => {
    audioEngine.init();
    if (deckId === 'A') {
      audioEngine.deckA.startScratch();
      setDeckA((prev) => ({ ...prev, isScratching: true, slipPosition: prev.currentTime }));
    } else {
      audioEngine.deckB.startScratch();
      setDeckB((prev) => ({ ...prev, isScratching: true, slipPosition: prev.currentTime }));
    }
  };

  const handleScratchMove = (deckId: 'A' | 'B', velocity: number) => {
    if (deckId === 'A') {
      audioEngine.deckA.scratchMove(velocity);
    } else {
      audioEngine.deckB.scratchMove(velocity);
    }
  };

  const handleScratchEnd = (deckId: 'A' | 'B') => {
    if (deckId === 'A') {
      audioEngine.deckA.endScratch();
      if (deckA.slipMode) {
        audioEngine.deckA.seek(deckA.slipPosition);
      }
      setDeckA((prev) => ({ ...prev, isScratching: false }));
    } else {
      audioEngine.deckB.endScratch();
      if (deckB.slipMode) {
        audioEngine.deckB.seek(deckB.slipPosition);
      }
      setDeckB((prev) => ({ ...prev, isScratching: false }));
    }
  };

  const handleNudge = (deckId: 'A' | 'B', amount: number) => {
    if (deckId === 'A') {
      const newRate = deckA.playbackRate + amount;
      audioEngine.deckA.setPlaybackRate(newRate);
      setTimeout(() => audioEngine.deckA.setPlaybackRate(deckA.playbackRate), 150);
    } else {
      const newRate = deckB.playbackRate + amount;
      audioEngine.deckB.setPlaybackRate(newRate);
      setTimeout(() => audioEngine.deckB.setPlaybackRate(deckB.playbackRate), 150);
    }
  };

  const handleSeek = (deckId: 'A' | 'B', time: number) => {
    if (deckId === 'A') {
      audioEngine.deckA.seek(time);
      setDeckA((prev) => ({ ...prev, currentTime: time }));
    } else {
      audioEngine.deckB.seek(time);
      setDeckB((prev) => ({ ...prev, currentTime: time }));
    }
  };

  // --- Hot Cues & Loops ---
  const handleSetCue = (deckId: 'A' | 'B', cueId: number) => {
    const cueColors = ['#06b6d4', '#f43f5e', '#10b981', '#f59e0b'];
    if (deckId === 'A') {
      const newCues = deckA.cues.filter((c) => c.id !== cueId);
      newCues.push({
        id: cueId,
        time: deckA.currentTime,
        label: `CUE ${cueId}`,
        color: cueColors[(cueId - 1) % cueColors.length],
      });
      newCues.sort((a, b) => a.id - b.id);
      setDeckA((prev) => ({ ...prev, cues: newCues, activeCue: cueId }));
    } else {
      const newCues = deckB.cues.filter((c) => c.id !== cueId);
      newCues.push({
        id: cueId,
        time: deckB.currentTime,
        label: `CUE ${cueId}`,
        color: cueColors[(cueId - 1) % cueColors.length],
      });
      newCues.sort((a, b) => a.id - b.id);
      setDeckB((prev) => ({ ...prev, cues: newCues, activeCue: cueId }));
    }
  };

  const handleTriggerCue = (deckId: 'A' | 'B', cueId: number) => {
    if (deckId === 'A') {
      const cue = deckA.cues.find((c) => c.id === cueId);
      if (cue) {
        audioEngine.deckA.seek(cue.time);
        setDeckA((prev) => ({ ...prev, currentTime: cue.time, activeCue: cueId }));
      }
    } else {
      const cue = deckB.cues.find((c) => c.id === cueId);
      if (cue) {
        audioEngine.deckB.seek(cue.time);
        setDeckB((prev) => ({ ...prev, currentTime: cue.time, activeCue: cueId }));
      }
    }
  };

  const handleDeleteCue = (deckId: 'A' | 'B', cueId: number) => {
    if (deckId === 'A') {
      setDeckA((prev) => ({ ...prev, cues: prev.cues.filter((c) => c.id !== cueId) }));
    } else {
      setDeckB((prev) => ({ ...prev, cues: prev.cues.filter((c) => c.id !== cueId) }));
    }
  };

  const handleToggleLoop = (deckId: 'A' | 'B', beats: number) => {
    const targetDeck = deckId === 'A' ? deckA : deckB;
    const isCurrentlyLooping = targetDeck.loopActive && targetDeck.loopLengthBeats === beats;

    if (isCurrentlyLooping) {
      // Exit loop
      if (deckId === 'A') setDeckA((prev) => ({ ...prev, loopActive: false }));
      else setDeckB((prev) => ({ ...prev, loopActive: false }));
    } else {
      // Activate loop
      const beatDuration = 60 / (targetDeck.bpm * (1 + targetDeck.pitchOffset / 100));
      const loopLenSecs = beatDuration * beats;
      const start = targetDeck.currentTime;
      const end = start + loopLenSecs;

      if (deckId === 'A') {
        setDeckA((prev) => ({
          ...prev,
          loopActive: true,
          loopStart: start,
          loopEnd: end,
          loopLengthBeats: beats,
        }));
      } else {
        setDeckB((prev) => ({
          ...prev,
          loopActive: true,
          loopStart: start,
          loopEnd: end,
          loopLengthBeats: beats,
        }));
      }
    }
  };

  // --- Mixer Controls ---
  const handleCrossfaderChange = (val: number) => {
    setCrossfader(val);
    audioEngine.setCrossfader(val);
  };

  const handleCrossfaderCurveChange = (curve: 'smooth' | 'scratch' | 'equal') => {
    setCrossfaderCurve(curve);
    audioEngine.setCrossfaderCurve(curve);
  };

  const handleVolumeChange = (deckId: 'A' | 'B', val: number) => {
    if (deckId === 'A') {
      setDeckA((prev) => ({ ...prev, volume: val }));
      audioEngine.deckA.setChannelVolume(val);
    } else {
      setDeckB((prev) => ({ ...prev, volume: val }));
      audioEngine.deckB.setChannelVolume(val);
    }
  };

  const handleGainChange = (deckId: 'A' | 'B', val: number) => {
    if (deckId === 'A') {
      setDeckA((prev) => ({ ...prev, gain: val }));
    } else {
      setDeckB((prev) => ({ ...prev, gain: val }));
    }
  };

  const handleEQChange = (deckId: 'A' | 'B', band: 'high' | 'mid' | 'low', val: number) => {
    if (deckId === 'A') {
      setDeckA((prev) => ({
        ...prev,
        eqHigh: band === 'high' ? val : prev.eqHigh,
        eqMid: band === 'mid' ? val : prev.eqMid,
        eqLow: band === 'low' ? val : prev.eqLow,
      }));
      if (band === 'high') audioEngine.deckA.setEQHigh(val);
      if (band === 'mid') audioEngine.deckA.setEQMid(val);
      if (band === 'low') audioEngine.deckA.setEQLow(val);
    } else {
      setDeckB((prev) => ({
        ...prev,
        eqHigh: band === 'high' ? val : prev.eqHigh,
        eqMid: band === 'mid' ? val : prev.eqMid,
        eqLow: band === 'low' ? val : prev.eqLow,
      }));
      if (band === 'high') audioEngine.deckB.setEQHigh(val);
      if (band === 'mid') audioEngine.deckB.setEQMid(val);
      if (band === 'low') audioEngine.deckB.setEQLow(val);
    }
  };

  const handleFilterChange = (deckId: 'A' | 'B', val: number) => {
    if (deckId === 'A') {
      setDeckA((prev) => ({ ...prev, filter: val }));
      audioEngine.deckA.setFilter(val);
    } else {
      setDeckB((prev) => ({ ...prev, filter: val }));
      audioEngine.deckB.setFilter(val);
    }
  };

  const handleToggleFX = (deckId: 'A' | 'B', fx: 'echo' | 'flanger' | 'bitcrush') => {
    if (deckId === 'A') {
      const nextEcho = fx === 'echo' ? !deckA.echoActive : deckA.echoActive;
      const nextFlanger = fx === 'flanger' ? !deckA.flangerActive : deckA.flangerActive;
      const nextBitcrush = fx === 'bitcrush' ? !deckA.bitcrushActive : deckA.bitcrushActive;

      setDeckA((prev) => ({
        ...prev,
        echoActive: nextEcho,
        flangerActive: nextFlanger,
        bitcrushActive: nextBitcrush,
      }));

      if (fx === 'echo') audioEngine.deckA.toggleEcho(nextEcho);
      if (fx === 'flanger') audioEngine.deckA.toggleFlanger(nextFlanger);
      if (fx === 'bitcrush') audioEngine.deckA.toggleBitcrush(nextBitcrush);
    } else {
      const nextEcho = fx === 'echo' ? !deckB.echoActive : deckB.echoActive;
      const nextFlanger = fx === 'flanger' ? !deckB.flangerActive : deckB.flangerActive;
      const nextBitcrush = fx === 'bitcrush' ? !deckB.bitcrushActive : deckB.bitcrushActive;

      setDeckB((prev) => ({
        ...prev,
        echoActive: nextEcho,
        flangerActive: nextFlanger,
        bitcrushActive: nextBitcrush,
      }));

      if (fx === 'echo') audioEngine.deckB.toggleEcho(nextEcho);
      if (fx === 'flanger') audioEngine.deckB.toggleFlanger(nextFlanger);
      if (fx === 'bitcrush') audioEngine.deckB.toggleBitcrush(nextBitcrush);
    }
  };

  // --- Track Loading ---
  const handleLoadTrack = (deckId: 'A' | 'B', track: Track) => {
    audioEngine.init();
    if (deckId === 'A') {
      audioEngine.deckA.stop();
      audioEngine.deckA.setSynthesizerPreset(track.visualPreset, track.bpm, track.duration);
      setDeckA((prev) => ({
        ...prev,
        track,
        bpm: track.bpm,
        duration: track.duration,
        currentTime: 0,
        isPlaying: false,
      }));
    } else {
      audioEngine.deckB.stop();
      audioEngine.deckB.setSynthesizerPreset(track.visualPreset, track.bpm, track.duration);
      setDeckB((prev) => ({
        ...prev,
        track,
        bpm: track.bpm,
        duration: track.duration,
        currentTime: 0,
        isPlaying: false,
      }));
    }
  };

  const handleUploadFile = async (deckId: 'A' | 'B', file: File) => {
    audioEngine.init();
    try {
      const isVideo = file.type.startsWith('video');
      const url = URL.createObjectURL(file);

      if (isVideo) {
        const videoEl = document.createElement('video');
        videoEl.src = url;
        videoEl.muted = false;
        videoEl.loop = true;
        videoEl.playsInline = true;
        videoEl.crossOrigin = 'anonymous';

        if (deckId === 'A') videoCompositor.videoElementA = videoEl;
        else videoCompositor.videoElementB = videoEl;
      }

      // Load audio data into deck
      if (deckId === 'A') {
        await audioEngine.deckA.loadAudioFile(file);
      } else {
        await audioEngine.deckB.loadAudioFile(file);
      }

      const customTrack: Track = {
        id: `custom-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        artist: 'User Media',
        genre: isVideo ? 'Custom Video MP4' : 'Custom Audio MP3',
        bpm: 128,
        key: '8A',
        duration: 180,
        visualPreset: 'custom',
        coverGradient: deckId === 'A' ? 'from-cyan-500 to-blue-600' : 'from-rose-500 to-amber-600',
        color: deckId === 'A' ? '#06b6d4' : '#f43f5e',
      };

      if (deckId === 'A') {
        setDeckA((prev) => ({
          ...prev,
          track: customTrack,
          duration: audioEngine.deckA.duration,
        }));
      } else {
        setDeckB((prev) => ({
          ...prev,
          track: customTrack,
          duration: audioEngine.deckB.duration,
        }));
      }
    } catch (err) {
      console.error('Failed to load user file', err);
    }
  };

  // --- Auto Mix AI Transition ---
  const handleTriggerAutoMix = () => {
    if (isAutoMixing) return;
    setIsAutoMixing(true);

    audioEngine.init();
    audioEngine.resume();

    // 1. Determine incoming deck based on crossfader position
    const incomingDeck = crossfader <= 0 ? 'B' : 'A';
    const outgoingDeck = incomingDeck === 'B' ? 'A' : 'B';

    // 2. Beatmatch incoming deck BPM
    if (incomingDeck === 'B') {
      handleSync('B');
      audioEngine.deckB.play();
      setDeckB((prev) => ({ ...prev, isPlaying: true }));
    } else {
      handleSync('A');
      audioEngine.deckA.play();
      setDeckA((prev) => ({ ...prev, isPlaying: true }));
    }

    // 3. Smooth crossfade ramp over 6 seconds
    const startVal = crossfader;
    const targetVal = incomingDeck === 'B' ? 1.0 : -1.0;
    const durationMs = 6000;
    const startTime = Date.now();

    const rampInterval = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      // Ease in-out interpolation
      const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const currentVal = startVal + (targetVal - startVal) * ease;

      handleCrossfaderChange(currentVal);

      // Filter sweep on outgoing deck
      if (outgoingDeck === 'A') {
        handleFilterChange('A', -0.6 * progress);
      } else {
        handleFilterChange('B', -0.6 * progress);
      }

      if (progress >= 1) {
        window.clearInterval(rampInterval);
        setIsAutoMixing(false);

        // Pause outgoing deck and reset its filter
        if (outgoingDeck === 'A') {
          audioEngine.deckA.pause();
          setDeckA((prev) => ({ ...prev, isPlaying: false, filter: 0 }));
          audioEngine.deckA.setFilter(0);
        } else {
          audioEngine.deckB.pause();
          setDeckB((prev) => ({ ...prev, isPlaying: false, filter: 0 }));
          audioEngine.deckB.setFilter(0);
        }
      }
    }, 40);
  };

  // --- Master Recording ---
  const handleToggleRecording = async () => {
    audioEngine.init();
    audioEngine.resume();

    if (!isRecording) {
      if (!audioEngine.masterMediaStreamDest) return;
      const started = videoCompositor.startRecording(audioEngine.masterMediaStreamDest);
      if (started) {
        setIsRecording(true);
        setRecordingSeconds(0);
        recordingTimerRef.current = window.setInterval(() => {
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);
      }
    } else {
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      const blob = await videoCompositor.stopRecording();
      setIsRecording(false);
      if (blob) {
        setRecordedBlob(blob);
        setIsRecordingModalOpen(true);
      }
    }
  };

  // --- Mic Talkover ---
  const handleToggleMic = async () => {
    const active = await audioEngine.toggleMicrophone(!isMicActive);
    setIsMicActive(active);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-300 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* Header Bar */}
      <Header
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        masterVolume={masterVolume}
        onMasterVolumeChange={(vol) => {
          setMasterVolume(vol);
          audioEngine.setMasterVolume(vol);
        }}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        onToggleRecording={handleToggleRecording}
        isMicActive={isMicActive}
        onToggleMic={handleToggleMic}
        isAutoMixing={isAutoMixing}
        onTriggerAutoMix={handleTriggerAutoMix}
        hapticsEnabled={hapticsEnabled}
        onToggleHaptics={() => setHapticsEnabled(!hapticsEnabled)}
      />

      {/* Main Workspace Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-2 sm:p-4 flex flex-col gap-3 pb-12">
        {/* Top Video Master Monitor (Always available or maximized in Video tab) */}
        <VideoMasterMonitor
          transitionMode={transitionMode}
          videoFX={videoFX}
          onTransitionModeChange={setTransitionMode}
          onToggleVideoFX={(key) => setVideoFX((prev) => ({ ...prev, [key]: !prev[key] }))}
          deckAPreset={deckA.track?.visualPreset || 'cyberpunk'}
          deckBPreset={deckB.track?.visualPreset || 'dubstep_tunnel'}
          deckABpm={deckA.bpm * (1 + deckA.pitchOffset / 100)}
          deckBBpm={deckB.bpm * (1 + deckB.pitchOffset / 100)}
          crossfader={crossfader}
        />

        {/* Dynamic Mobile View Tabs */}
        {currentTab === 'dual' && (
          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-3">
            {/* Left: Deck A */}
            <div className="lg:col-span-4 flex flex-col">
              <Deck
                deck={deckA}
                otherDeckBpm={deckB.bpm * (1 + deckB.pitchOffset / 100)}
                onPlayPause={() => handlePlayPause('A')}
                onCueDown={() => handleCueDown('A')}
                onCueUp={() => handleCueUp('A')}
                onSync={() => handleSync('A')}
                onPitchChange={(offset) => handlePitchChange('A', offset)}
                onPitchRangeChange={(range) => handlePitchRangeChange('A', range)}
                onKeyLockToggle={() => handleKeyLockToggle('A')}
                onSlipToggle={() => handleSlipToggle('A')}
                onScratchStart={() => handleScratchStart('A')}
                onScratchMove={(vel) => handleScratchMove('A', vel)}
                onScratchEnd={() => handleScratchEnd('A')}
                onNudge={(amt) => handleNudge('A', amt)}
                onSeek={(time) => handleSeek('A', time)}
                onSetCue={(cueId) => handleSetCue('A', cueId)}
                onTriggerCue={(cueId) => handleTriggerCue('A', cueId)}
                onDeleteCue={(cueId) => handleDeleteCue('A', cueId)}
                onToggleLoop={(beats) => handleToggleLoop('A', beats)}
                onOpenTrackBrowser={() => {
                  setTargetDeckForTrack('A');
                  setIsTrackBrowserOpen(true);
                }}
                onUploadFile={(file) => handleUploadFile('A', file)}
              />
            </div>

            {/* Center: DJ Mixer */}
            <div className="lg:col-span-4 flex flex-col">
              <CenterMixer
                deckA={deckA}
                deckB={deckB}
                crossfader={crossfader}
                crossfaderCurve={crossfaderCurve}
                masterVU={masterVU}
                onCrossfaderChange={handleCrossfaderChange}
                onCrossfaderCurveChange={handleCrossfaderCurveChange}
                onVolumeChange={handleVolumeChange}
                onGainChange={handleGainChange}
                onEQChange={handleEQChange}
                onFilterChange={handleFilterChange}
                onToggleFX={handleToggleFX}
              />
            </div>

            {/* Right: Deck B */}
            <div className="lg:col-span-4 flex flex-col">
              <Deck
                deck={deckB}
                otherDeckBpm={deckA.bpm * (1 + deckA.pitchOffset / 100)}
                onPlayPause={() => handlePlayPause('B')}
                onCueDown={() => handleCueDown('B')}
                onCueUp={() => handleCueUp('B')}
                onSync={() => handleSync('B')}
                onPitchChange={(offset) => handlePitchChange('B', offset)}
                onPitchRangeChange={(range) => handlePitchRangeChange('B', range)}
                onKeyLockToggle={() => handleKeyLockToggle('B')}
                onSlipToggle={() => handleSlipToggle('B')}
                onScratchStart={() => handleScratchStart('B')}
                onScratchMove={(vel) => handleScratchMove('B', vel)}
                onScratchEnd={() => handleScratchEnd('B')}
                onNudge={(amt) => handleNudge('B', amt)}
                onSeek={(time) => handleSeek('B', time)}
                onSetCue={(cueId) => handleSetCue('B', cueId)}
                onTriggerCue={(cueId) => handleTriggerCue('B', cueId)}
                onDeleteCue={(cueId) => handleDeleteCue('B', cueId)}
                onToggleLoop={(beats) => handleToggleLoop('B', beats)}
                onOpenTrackBrowser={() => {
                  setTargetDeckForTrack('B');
                  setIsTrackBrowserOpen(true);
                }}
                onUploadFile={(file) => handleUploadFile('B', file)}
              />
            </div>
          </div>
        )}

        {currentTab === 'deckA' && (
          <div className="flex flex-col gap-3">
            <Deck
              deck={deckA}
              otherDeckBpm={deckB.bpm * (1 + deckB.pitchOffset / 100)}
              onPlayPause={() => handlePlayPause('A')}
              onCueDown={() => handleCueDown('A')}
              onCueUp={() => handleCueUp('A')}
              onSync={() => handleSync('A')}
              onPitchChange={(offset) => handlePitchChange('A', offset)}
              onPitchRangeChange={(range) => handlePitchRangeChange('A', range)}
              onKeyLockToggle={() => handleKeyLockToggle('A')}
              onSlipToggle={() => handleSlipToggle('A')}
              onScratchStart={() => handleScratchStart('A')}
              onScratchMove={(vel) => handleScratchMove('A', vel)}
              onScratchEnd={() => handleScratchEnd('A')}
              onNudge={(amt) => handleNudge('A', amt)}
              onSeek={(time) => handleSeek('A', time)}
              onSetCue={(cueId) => handleSetCue('A', cueId)}
              onTriggerCue={(cueId) => handleTriggerCue('A', cueId)}
              onDeleteCue={(cueId) => handleDeleteCue('A', cueId)}
              onToggleLoop={(beats) => handleToggleLoop('A', beats)}
              onOpenTrackBrowser={() => {
                setTargetDeckForTrack('A');
                setIsTrackBrowserOpen(true);
              }}
              onUploadFile={(file) => handleUploadFile('A', file)}
            />
          </div>
        )}

        {currentTab === 'deckB' && (
          <div className="flex flex-col gap-3">
            <Deck
              deck={deckB}
              otherDeckBpm={deckA.bpm * (1 + deckA.pitchOffset / 100)}
              onPlayPause={() => handlePlayPause('B')}
              onCueDown={() => handleCueDown('B')}
              onCueUp={() => handleCueUp('B')}
              onSync={() => handleSync('B')}
              onPitchChange={(offset) => handlePitchChange('B', offset)}
              onPitchRangeChange={(range) => handlePitchRangeChange('B', range)}
              onKeyLockToggle={() => handleKeyLockToggle('B')}
              onSlipToggle={() => handleSlipToggle('B')}
              onScratchStart={() => handleScratchStart('B')}
              onScratchMove={(vel) => handleScratchMove('B', vel)}
              onScratchEnd={() => handleScratchEnd('B')}
              onNudge={(amt) => handleNudge('B', amt)}
              onSeek={(time) => handleSeek('B', time)}
              onSetCue={(cueId) => handleSetCue('B', cueId)}
              onTriggerCue={(cueId) => handleTriggerCue('B', cueId)}
              onDeleteCue={(cueId) => handleDeleteCue('B', cueId)}
              onToggleLoop={(beats) => handleToggleLoop('B', beats)}
              onOpenTrackBrowser={() => {
                setTargetDeckForTrack('B');
                setIsTrackBrowserOpen(true);
              }}
              onUploadFile={(file) => handleUploadFile('B', file)}
            />
          </div>
        )}

        {currentTab === 'mixer' && (
          <div className="flex flex-col gap-3">
            <CenterMixer
              deckA={deckA}
              deckB={deckB}
              crossfader={crossfader}
              crossfaderCurve={crossfaderCurve}
              masterVU={masterVU}
              onCrossfaderChange={handleCrossfaderChange}
              onCrossfaderCurveChange={handleCrossfaderCurveChange}
              onVolumeChange={handleVolumeChange}
              onGainChange={handleGainChange}
              onEQChange={handleEQChange}
              onFilterChange={handleFilterChange}
              onToggleFX={handleToggleFX}
            />
          </div>
        )}

        {currentTab === 'video' && (
          <div className="flex flex-col gap-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
              <h3 className="text-sm font-black text-white">LIVE VIDEO MATRIX & STROBE</h3>
              <p className="text-xs text-zinc-400">
                Composite Deck A and Deck B live visualizers with audio-reactive synchronization, wipes, and shader FX.
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCrossfaderChange(-1)}
                  className="flex-1 py-2 bg-cyan-600 font-bold text-black rounded text-xs active:scale-95 transition-all"
                >
                  FULL DECK A VIDEO
                </button>
                <button
                  onClick={() => handleCrossfaderChange(0)}
                  className="flex-1 py-2 bg-zinc-800 font-bold text-white rounded text-xs active:scale-95 transition-all border border-zinc-700"
                >
                  50/50 BLEND
                </button>
                <button
                  onClick={() => handleCrossfaderChange(1)}
                  className="flex-1 py-2 bg-rose-600 font-bold text-white rounded text-xs active:scale-95 transition-all"
                >
                  FULL DECK B VIDEO
                </button>
              </div>
            </div>
          </div>
        )}

        {currentTab === 'pads' && (
          <div className="flex flex-col gap-3">
            <PerformancePads
              activeDeck={activePadDeck}
              onSelectActiveDeck={setActivePadDeck}
              onPlaySample={(soundId) => audioEngine.playSample(soundId)}
              onTriggerCue={(deckId, cueId) => handleTriggerCue(deckId, cueId)}
              onToggleLoop={(deckId, beats) => handleToggleLoop(deckId, beats)}
              onTriggerFXRoll={(deckId, fxType) => {
                audioEngine.playSample('scratch_fx');
              }}
            />
          </div>
        )}

        {/* Bottom Quick Performance Pads in Dual Mode */}
        {currentTab === 'dual' && (
          <div className="mt-2">
            <PerformancePads
              activeDeck={activePadDeck}
              onSelectActiveDeck={setActivePadDeck}
              onPlaySample={(soundId) => audioEngine.playSample(soundId)}
              onTriggerCue={(deckId, cueId) => handleTriggerCue(deckId, cueId)}
              onToggleLoop={(deckId, beats) => handleToggleLoop(deckId, beats)}
              onTriggerFXRoll={(deckId, fxType) => {
                audioEngine.playSample('scratch_fx');
              }}
            />
          </div>
        )}
      </main>

      {/* Track Browser Modal */}
      <TrackBrowserModal
        isOpen={isTrackBrowserOpen}
        onClose={() => setIsTrackBrowserOpen(false)}
        onLoadTrack={(deckId, track) => handleLoadTrack(deckId, track)}
        onUploadFile={(deckId, file) => handleUploadFile(deckId, file)}
      />

      {/* Recording Preview Modal */}
      <RecordingModal
        videoBlob={recordedBlob}
        onClose={() => {
          setIsRecordingModalOpen(false);
          setRecordedBlob(null);
        }}
      />
    </div>
  );
}
