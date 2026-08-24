// Real-time Web Audio API DJ Engine for Deck A and Deck B
import { SamplerSound } from '../types';

export class DJAudioEngine {
  private ctx: AudioContext | null = null;
  private isInitialized = false;

  // Master nodes
  private masterGain: GainNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  public masterAnalyser: AnalyserNode | null = null;
  public masterMediaStreamDest: MediaStreamAudioDestinationNode | null = null;

  // Microphone
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micGain: GainNode | null = null;
  private isMicActive = false;

  // Decks
  public deckA: DeckAudioNode;
  public deckB: DeckAudioNode;

  // Crossfader: -1 (full A) to +1 (full B)
  private crossfaderPosition = 0;
  private crossfaderCurve: 'smooth' | 'scratch' | 'equal' = 'smooth';

  // Sampler
  private samplerGain: GainNode | null = null;

  constructor() {
    this.deckA = new DeckAudioNode('A');
    this.deckB = new DeckAudioNode('B');
  }

  public init() {
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioContextClass();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.9;

    this.masterLimiter = this.ctx.createDynamicsCompressor();
    this.masterLimiter.threshold.value = -1.5;
    this.masterLimiter.knee.value = 3;
    this.masterLimiter.ratio.value = 12;
    this.masterLimiter.attack.value = 0.003;
    this.masterLimiter.release.value = 0.25;

    this.masterAnalyser = this.ctx.createAnalyser();
    this.masterAnalyser.fftSize = 256;

    this.masterMediaStreamDest = this.ctx.createMediaStreamDestination();

    // Connect master chain
    this.masterGain.connect(this.masterLimiter);
    this.masterLimiter.connect(this.masterAnalyser);
    this.masterAnalyser.connect(this.ctx.destination);
    this.masterAnalyser.connect(this.masterMediaStreamDest);

    // Sampler setup
    this.samplerGain = this.ctx.createGain();
    this.samplerGain.gain.value = 0.85;
    this.samplerGain.connect(this.masterGain);

    // Initialize decks
    this.deckA.init(this.ctx, this.masterGain);
    this.deckB.init(this.ctx, this.masterGain);

    this.updateCrossfader(this.crossfaderPosition);
    this.isInitialized = true;
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMasterVolume(vol: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1.5, vol)), this.ctx.currentTime, 0.05);
    }
  }

  public setCrossfader(pos: number) {
    this.crossfaderPosition = Math.max(-1, Math.min(1, pos));
    this.updateCrossfader(this.crossfaderPosition);
  }

  public setCrossfaderCurve(curve: 'smooth' | 'scratch' | 'equal') {
    this.crossfaderCurve = curve;
    this.updateCrossfader(this.crossfaderPosition);
  }

  private updateCrossfader(pos: number) {
    if (!this.ctx) return;
    // Map -1..1 to 0..1
    const x = (pos + 1) / 2; // 0 = full A, 1 = full B

    let gainA = 1;
    let gainB = 1;

    if (this.crossfaderCurve === 'smooth') {
      // Equal power sine curve
      gainA = Math.cos(x * 0.5 * Math.PI);
      gainB = Math.sin(x * 0.5 * Math.PI);
    } else if (this.crossfaderCurve === 'scratch') {
      // Fast cut curve for scratching
      gainA = x < 0.05 ? 1 : x > 0.95 ? 0 : Math.max(0, 1 - (x - 0.05) / 0.45);
      gainB = x > 0.95 ? 1 : x < 0.05 ? 0 : Math.max(0, (x - 0.5) / 0.45);
      if (x <= 0.5) gainA = 1;
      if (x >= 0.5) gainB = 1;
    } else {
      // Linear
      gainA = 1 - x;
      gainB = x;
    }

    this.deckA.setCrossfaderGain(gainA);
    this.deckB.setCrossfaderGain(gainB);
  }

  public getMasterVU(): number {
    if (!this.masterAnalyser) return 0;
    const data = new Uint8Array(this.masterAnalyser.frequencyBinCount);
    this.masterAnalyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    return (sum / data.length) / 255;
  }

  public async toggleMicrophone(on: boolean, onDucking?: (active: boolean) => void) {
    if (!this.ctx) this.init();
    if (!this.ctx) return false;

    if (!on) {
      if (this.micStream) {
        this.micStream.getTracks().forEach(t => t.stop());
        this.micStream = null;
      }
      this.isMicActive = false;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.1);
      }
      if (onDucking) onDucking(false);
      return false;
    }

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micSource = this.ctx.createMediaStreamSource(this.micStream);
      this.micGain = this.ctx.createGain();
      this.micGain.gain.value = 1.0;

      // Talkover ducking: reduce master music volume slightly
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.65, this.ctx.currentTime, 0.1);
      }
      if (onDucking) onDucking(true);

      this.micSource.connect(this.micGain);
      if (this.masterLimiter) {
        this.micGain.connect(this.masterLimiter);
      }
      this.isMicActive = true;
      return true;
    } catch (err) {
      console.warn('Microphone permission denied or unavailable', err);
      return false;
    }
  }

  // --- Sampler Soundboard Synthesis ---
  public playSample(soundId: string) {
    if (!this.ctx || !this.samplerGain) {
      this.init();
    }
    if (!this.ctx || !this.samplerGain) return;
    const now = this.ctx.currentTime;

    switch (soundId) {
      case 'airhorn':
        this.synthAirhorn(now);
        break;
      case 'laser':
        this.synthLaser(now);
        break;
      case 'drop_bass':
        this.synthVocalDrop(now);
        break;
      case 'sub_808':
        this.synth808(now);
        break;
      case 'siren':
        this.synthSiren(now);
        break;
      case 'scratch_fx':
        this.synthScratchFx(now);
        break;
      case 'rewind':
        this.synthRewind(now);
        break;
      case 'snare_roll':
        this.synthSnareRoll(now);
        break;
      default:
        this.synthLaser(now);
    }
  }

  private synthAirhorn(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    // Classic dancehall airhorn blast pattern (3 blasts)
    const pitches = [466.16, 466.16, 466.16]; // Bb4
    const delays = [0, 0.12, 0.28];
    const durations = [0.08, 0.08, 0.35];

    pitches.forEach((freq, idx) => {
      const osc1 = this.ctx!.createOscillator();
      const osc2 = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(freq, time + delays[idx]);
      osc2.frequency.setValueAtTime(freq * 1.503, time + delays[idx]); // minor 5th layer

      gain.gain.setValueAtTime(0, time + delays[idx]);
      gain.gain.linearRampToValueAtTime(0.7, time + delays[idx] + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + delays[idx] + durations[idx]);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.samplerGain!);

      osc1.start(time + delays[idx]);
      osc2.start(time + delays[idx]);
      osc1.stop(time + delays[idx] + durations[idx]);
      osc2.stop(time + delays[idx] + durations[idx]);
    });
  }

  private synthLaser(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(2400, time);
    osc.frequency.exponentialRampToValueAtTime(100, time + 0.3);

    gain.gain.setValueAtTime(0.6, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

    osc.connect(gain);
    gain.connect(this.samplerGain);
    osc.start(time);
    osc.stop(time + 0.35);
  }

  private synth808(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.15);

    gain.gain.setValueAtTime(0.9, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.8);

    osc.connect(gain);
    gain.connect(this.samplerGain);
    osc.start(time);
    osc.stop(time + 0.85);
  }

  private synthSiren(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(500, time);
    // Siren pitch modulation
    for (let i = 0; i < 4; i++) {
      const t = time + i * 0.25;
      osc.frequency.linearRampToValueAtTime(1100, t + 0.12);
      osc.frequency.linearRampToValueAtTime(500, t + 0.25);
    }

    gain.gain.setValueAtTime(0.5, time);
    gain.gain.setValueAtTime(0.5, time + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 1.1);

    osc.connect(gain);
    gain.connect(this.samplerGain);
    osc.start(time);
    osc.stop(time + 1.15);
  }

  private synthVocalDrop(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    // Formant vocal synth "DROP"
    const osc = this.ctx.createOscillator();
    const bpf = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, time);
    osc.frequency.exponentialRampToValueAtTime(55, time + 0.4);

    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(800, time);
    bpf.frequency.exponentialRampToValueAtTime(300, time + 0.4);
    bpf.Q.value = 5.0;

    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);

    osc.connect(bpf);
    bpf.connect(gain);
    gain.connect(this.samplerGain);
    osc.start(time);
    osc.stop(time + 0.55);
  }

  private synthScratchFx(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    // DJ turntable "chhh-wikki-wikki" noise & tone
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';

    osc.frequency.setValueAtTime(200, time);
    osc.frequency.linearRampToValueAtTime(1200, time + 0.08);
    osc.frequency.linearRampToValueAtTime(300, time + 0.16);
    osc.frequency.linearRampToValueAtTime(1600, time + 0.24);
    osc.frequency.linearRampToValueAtTime(150, time + 0.35);

    gain.gain.setValueAtTime(0.7, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);

    osc.connect(gain);
    gain.connect(this.samplerGain);
    osc.start(time);
    osc.stop(time + 0.4);
  }

  private synthRewind(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';

    osc.frequency.setValueAtTime(1200, time);
    osc.frequency.exponentialRampToValueAtTime(80, time + 0.6);

    gain.gain.setValueAtTime(0.7, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);

    osc.connect(gain);
    gain.connect(this.samplerGain);
    osc.start(time);
    osc.stop(time + 0.65);
  }

  private synthSnareRoll(time: number) {
    if (!this.ctx || !this.samplerGain) return;
    const hits = 8;
    const interval = 0.06;

    for (let i = 0; i < hits; i++) {
      const t = time + i * interval;
      // White noise buffer
      const bufferSize = this.ctx.sampleRate * 0.05;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let j = 0; j < bufferSize; j++) {
        output[j] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1000;

      const gain = this.ctx.createGain();
      const velocity = (i + 1) / hits; // crescendo
      gain.gain.setValueAtTime(0.3 * velocity, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.samplerGain);

      noise.start(t);
      noise.stop(t + 0.055);
    }
  }
}

// --- Deck Audio Node (Single Deck Channel) ---
export class DeckAudioNode {
  public id: 'A' | 'B';
  private ctx: AudioContext | null = null;
  private masterDestination: GainNode | null = null;

  // Graph nodes
  public channelGain: GainNode | null = null;
  public crossfaderGain: GainNode | null = null;
  public eqLow: BiquadFilterNode | null = null;
  public eqMid: BiquadFilterNode | null = null;
  public eqHigh: BiquadFilterNode | null = null;
  public djFilter: BiquadFilterNode | null = null;
  public analyser: AnalyserNode | null = null;

  // Audio FX Nodes
  public delayNode: DelayNode | null = null;
  public delayFeedback: GainNode | null = null;
  public delayWet: GainNode | null = null;
  public flangerNode: DelayNode | null = null;
  public flangerLFO: OscillatorNode | null = null;
  public flangerWet: GainNode | null = null;
  public bitcrushWaveShaper: WaveShaperNode | null = null;
  public bitcrushWet: GainNode | null = null;

  // Playback engine
  private audioElement: HTMLAudioElement | null = null;
  private audioSourceNode: MediaElementAudioSourceNode | null = null;
  private audioBuffer: AudioBuffer | null = null;
  private bufferSource: AudioBufferSourceNode | null = null;
  private isSynthesizerMode = true;
  private synthInterval: number | null = null;
  private playbackRate = 1.0;
  public isPlaying = false;
  public currentTime = 0;
  public duration = 180;
  public bpm = 128;
  public visualPreset = 'cyberpunk';

  // Scratch sound synthesis
  private scratchOsc: OscillatorNode | null = null;
  private scratchGain: GainNode | null = null;
  private isScratching = false;

  constructor(id: 'A' | 'B') {
    this.id = id;
  }

  public init(ctx: AudioContext, masterDest: GainNode) {
    this.ctx = ctx;
    this.masterDestination = masterDest;

    // Build processing chain
    this.channelGain = ctx.createGain();
    this.channelGain.gain.value = 0.9;

    this.crossfaderGain = ctx.createGain();
    this.crossfaderGain.gain.value = 1.0;

    // 3-band Isolator EQ
    this.eqLow = ctx.createBiquadFilter();
    this.eqLow.type = 'lowshelf';
    this.eqLow.frequency.value = 250;
    this.eqLow.gain.value = 0; // dB

    this.eqMid = ctx.createBiquadFilter();
    this.eqMid.type = 'peaking';
    this.eqMid.frequency.value = 1000;
    this.eqMid.Q.value = 1.0;
    this.eqMid.gain.value = 0;

    this.eqHigh = ctx.createBiquadFilter();
    this.eqHigh.type = 'highshelf';
    this.eqHigh.frequency.value = 3500;
    this.eqHigh.gain.value = 0;

    // Bi-directional DJ Filter (HPF / LPF)
    this.djFilter = ctx.createBiquadFilter();
    this.djFilter.type = 'allpass'; // default neutral
    this.djFilter.frequency.value = 1000;
    this.djFilter.Q.value = 2.0;

    // FX: Delay / Echo
    this.delayNode = ctx.createDelay();
    this.delayNode.delayTime.value = (60 / this.bpm) * 0.75; // 3/4 beat delay
    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.value = 0.4;
    this.delayWet = ctx.createGain();
    this.delayWet.gain.value = 0;

    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.delayWet);

    // FX: Flanger
    this.flangerNode = ctx.createDelay();
    this.flangerNode.delayTime.value = 0.003;
    this.flangerWet = ctx.createGain();
    this.flangerWet.gain.value = 0;
    this.flangerNode.connect(this.flangerWet);

    // FX: Bitcrusher / Distortion
    this.bitcrushWaveShaper = ctx.createWaveShaper();
    this.bitcrushWaveShaper.curve = this.makeDistortionCurve(30);
    this.bitcrushWet = ctx.createGain();
    this.bitcrushWet.gain.value = 0;
    this.bitcrushWaveShaper.connect(this.bitcrushWet);

    // Analyser
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 128;

    // Connect node chain:
    // Input -> EQ Low -> EQ Mid -> EQ High -> DJ Filter -> Channel Gain -> Crossfader Gain -> Analyser -> Master
    this.eqLow.connect(this.eqMid);
    this.eqMid.connect(this.eqHigh);
    this.eqHigh.connect(this.djFilter);

    // Filter sends to dry and FX buses
    this.djFilter.connect(this.channelGain);
    this.djFilter.connect(this.delayNode);
    this.djFilter.connect(this.flangerNode);
    this.djFilter.connect(this.bitcrushWaveShaper);

    // Mix FX into channel gain
    this.delayWet.connect(this.channelGain);
    this.flangerWet.connect(this.channelGain);
    this.bitcrushWet.connect(this.channelGain);

    this.channelGain.connect(this.crossfaderGain);
    this.crossfaderGain.connect(this.analyser);
    this.analyser.connect(this.masterDestination);
  }

  private makeDistortionCurve(amount = 20) {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  // --- Sound & Track Control ---
  public loadAudioFile(file: File): Promise<void> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          if (!this.ctx) return;
          const arrayBuffer = e.target?.result as ArrayBuffer;
          this.audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
          this.duration = this.audioBuffer.duration;
          this.isSynthesizerMode = false;
          resolve();
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }

  public setSynthesizerPreset(preset: string, bpm: number, duration: number) {
    this.isSynthesizerMode = true;
    this.visualPreset = preset;
    this.bpm = bpm;
    this.duration = duration;
    if (this.delayNode && this.ctx) {
      this.delayNode.delayTime.setTargetAtTime((60 / this.bpm) * 0.75, this.ctx.currentTime, 0.05);
    }
  }

  public play(startTime?: number) {
    if (!this.ctx) return;
    if (startTime !== undefined) {
      this.currentTime = Math.max(0, Math.min(this.duration, startTime));
    }
    this.isPlaying = true;

    if (this.isSynthesizerMode) {
      this.startSynthesizerClock();
    } else if (this.audioBuffer) {
      this.startBufferPlayback();
    }
  }

  public pause() {
    this.isPlaying = false;
    if (this.synthInterval) {
      window.clearInterval(this.synthInterval);
      this.synthInterval = null;
    }
    if (this.bufferSource) {
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // ignore if already stopped
      }
      this.bufferSource = null;
    }
  }

  public stop() {
    this.pause();
    this.currentTime = 0;
  }

  public seek(time: number) {
    this.currentTime = Math.max(0, Math.min(this.duration, time));
    if (this.isPlaying && !this.isSynthesizerMode) {
      this.pause();
      this.play(this.currentTime);
    }
  }

  public setPlaybackRate(rate: number) {
    this.playbackRate = Math.max(0.2, Math.min(2.0, rate));
    if (this.bufferSource && this.ctx) {
      this.bufferSource.playbackRate.setValueAtTime(this.playbackRate, this.ctx.currentTime);
    }
  }

  public setChannelVolume(vol: number) {
    if (this.channelGain && this.ctx) {
      this.channelGain.gain.setTargetAtTime(Math.max(0, Math.min(1.5, vol)), this.ctx.currentTime, 0.05);
    }
  }

  public setCrossfaderGain(gain: number) {
    if (this.crossfaderGain && this.ctx) {
      this.crossfaderGain.gain.setTargetAtTime(Math.max(0, Math.min(1.5, gain)), this.ctx.currentTime, 0.02);
    }
  }

  // 3-Band EQ (normalized 0 to 1, 0.5 = 0dB, 0 = -26dB, 1 = +6dB)
  public setEQLow(val: number) {
    if (!this.eqLow || !this.ctx) return;
    const gainDb = val <= 0.5 ? -26 + val * 52 : (val - 0.5) * 12;
    this.eqLow.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.05);
  }

  public setEQMid(val: number) {
    if (!this.eqMid || !this.ctx) return;
    const gainDb = val <= 0.5 ? -26 + val * 52 : (val - 0.5) * 12;
    this.eqMid.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.05);
  }

  public setEQHigh(val: number) {
    if (!this.eqHigh || !this.ctx) return;
    const gainDb = val <= 0.5 ? -26 + val * 52 : (val - 0.5) * 12;
    this.eqHigh.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.05);
  }

  // Bi-directional DJ Color Filter (-1 to +1)
  public setFilter(val: number) {
    if (!this.djFilter || !this.ctx) return;
    if (Math.abs(val) < 0.03) {
      // Neutral bypass
      this.djFilter.type = 'allpass';
      this.djFilter.frequency.setTargetAtTime(1000, this.ctx.currentTime, 0.05);
      return;
    }

    if (val < 0) {
      // Low-pass filter (sweeps 20000Hz down to 150Hz)
      this.djFilter.type = 'lowpass';
      const norm = (val + 1); // 0 to 1
      const freq = 150 * Math.pow(20000 / 150, norm);
      this.djFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
      this.djFilter.Q.setTargetAtTime(2.5 + (1 - norm) * 4, this.ctx.currentTime, 0.05);
    } else {
      // High-pass filter (sweeps 20Hz up to 8000Hz)
      this.djFilter.type = 'highpass';
      const freq = 20 * Math.pow(8000 / 20, val);
      this.djFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
      this.djFilter.Q.setTargetAtTime(2.5 + val * 4, this.ctx.currentTime, 0.05);
    }
  }

  public toggleEcho(active: boolean) {
    if (this.delayWet && this.ctx) {
      this.delayWet.gain.setTargetAtTime(active ? 0.6 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public toggleFlanger(active: boolean) {
    if (this.flangerWet && this.ctx) {
      this.flangerWet.gain.setTargetAtTime(active ? 0.7 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public toggleBitcrush(active: boolean) {
    if (this.bitcrushWet && this.ctx) {
      this.bitcrushWet.gain.setTargetAtTime(active ? 0.75 : 0, this.ctx.currentTime, 0.05);
    }
  }

  // --- Real-time Vinyl Scratching Physics & Audio ---
  public startScratch() {
    if (!this.ctx || !this.eqLow) return;
    this.isScratching = true;
    const now = this.ctx.currentTime;

    this.scratchOsc = this.ctx.createOscillator();
    this.scratchGain = this.ctx.createGain();

    this.scratchOsc.type = 'sawtooth';
    this.scratchOsc.frequency.setValueAtTime(300, now);
    this.scratchGain.gain.setValueAtTime(0.001, now);

    this.scratchOsc.connect(this.scratchGain);
    this.scratchGain.connect(this.eqLow);
    this.scratchOsc.start(now);
  }

  public scratchMove(velocity: number) {
    // velocity: -5 to +5 (rate of spin change)
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const absVel = Math.abs(velocity);

    // Scrub current time
    this.currentTime = Math.max(0, Math.min(this.duration, this.currentTime + velocity * 0.05));

    if (this.scratchOsc && this.scratchGain) {
      const pitch = 150 + absVel * 380;
      this.scratchOsc.frequency.setTargetAtTime(pitch, now, 0.015);
      const vol = Math.min(0.6, absVel * 0.35);
      this.scratchGain.gain.setTargetAtTime(vol, now, 0.015);
    }
  }

  public endScratch() {
    this.isScratching = false;
    if (this.scratchGain && this.ctx) {
      this.scratchGain.gain.setTargetAtTime(0.001, this.ctx.currentTime, 0.05);
      setTimeout(() => {
        if (this.scratchOsc) {
          try {
            this.scratchOsc.stop();
            this.scratchOsc.disconnect();
          } catch {
            // ignore
          }
          this.scratchOsc = null;
          this.scratchGain = null;
        }
      }, 80);
    }
  }

  public getVU(): number {
    if (!this.analyser) return 0;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    return (sum / data.length) / 255;
  }

  // --- Real-time Procedural Synthesizer for EDM / Club Tracks ---
  private startSynthesizerClock() {
    if (this.synthInterval) window.clearInterval(this.synthInterval);
    const stepMs = 50; // 20 updates per sec

    this.synthInterval = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      this.currentTime += (stepMs / 1000) * this.playbackRate;
      if (this.currentTime >= this.duration) {
        this.currentTime = 0; // loop track
      }

      // Generate musical beat events on every 16th beat
      const beatDuration = 60 / this.bpm;
      const currentBeat = (this.currentTime / beatDuration);
      const stepInMeasure = Math.floor(currentBeat * 4) % 16;
      const prevStep = Math.floor((this.currentTime - (stepMs / 1000) * this.playbackRate) / beatDuration * 4) % 16;

      if (stepInMeasure !== prevStep) {
        this.playSynthesizerStep(stepInMeasure, this.ctx.currentTime);
      }
    }, stepMs);
  }

  private playSynthesizerStep(step: number, time: number) {
    if (!this.ctx || !this.eqLow) return;

    // 1. Kick Drum on beats 0, 4, 8, 12 (Four on the floor)
    if (step === 0 || step === 4 || step === 8 || step === 12) {
      this.synthKick(time);
    }

    // 2. Clap / Snare on beats 4, 12
    if (step === 4 || step === 12) {
      this.synthClap(time);
    }

    // 3. Hi-Hats on offbeats 2, 6, 10, 14
    if (step % 2 === 0) {
      const openHat = step % 4 === 2;
      this.synthHiHat(time, openHat);
    }

    // 4. Bassline & Synths specific to visual preset
    this.synthMelodyPattern(step, time);
  }

  private synthKick(time: number) {
    if (!this.ctx || !this.eqLow) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.08);

    gain.gain.setValueAtTime(0.7, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.eqLow);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private synthClap(time: number) {
    if (!this.ctx || !this.eqLow) return;
    const bufferSize = this.ctx.sampleRate * 0.12;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const bpf = this.ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 1200;
    bpf.Q.value = 2.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    noise.connect(bpf);
    bpf.connect(gain);
    gain.connect(this.eqLow);

    noise.start(time);
    noise.stop(time + 0.15);
  }

  private synthHiHat(time: number, isOpen: boolean) {
    if (!this.ctx || !this.eqLow) return;
    const bufferSize = this.ctx.sampleRate * (isOpen ? 0.15 : 0.04);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const hpf = this.ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 7000;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isOpen ? 0.35 : 0.2, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (isOpen ? 0.14 : 0.035));

    noise.connect(hpf);
    hpf.connect(gain);
    gain.connect(this.eqLow);

    noise.start(time);
    noise.stop(time + (isOpen ? 0.15 : 0.04));
  }

  private synthMelodyPattern(step: number, time: number) {
    if (!this.ctx || !this.eqLow) return;

    // Pitch notes table (A minor / Cyberpunk scale: A, C, D, E, G)
    const notesCyberpunk = [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 329.63];
    const notesTechno = [55, 65.41, 73.42, 82.41, 55, 110, 65.41, 55];
    const notesSunset = [174.61, 220, 261.63, 329.63, 392, 440, 523.25];

    let note = 110;
    if (this.visualPreset === 'acid_techno') {
      note = notesTechno[step % notesTechno.length];
    } else if (this.visualPreset === 'sunset_groove') {
      note = notesSunset[step % notesSunset.length];
    } else {
      note = notesCyberpunk[(step * 3) % notesCyberpunk.length];
    }

    // Acid 303 bass synth or Lead arpeggio
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = this.visualPreset === 'acid_techno' ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(note, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, time);
    filter.frequency.exponentialRampToValueAtTime(2800, time + 0.05);
    filter.frequency.exponentialRampToValueAtTime(300, time + 0.15);
    filter.Q.value = 6.0;

    gain.gain.setValueAtTime(0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.eqLow);

    osc.start(time);
    osc.stop(time + 0.2);
  }

  private startBufferPlayback() {
    if (!this.ctx || !this.audioBuffer || !this.eqLow) return;
    this.bufferSource = this.ctx.createBufferSource();
    this.bufferSource.buffer = this.audioBuffer;
    this.bufferSource.playbackRate.value = this.playbackRate;
    this.bufferSource.loop = true;

    this.bufferSource.connect(this.eqLow);
    this.bufferSource.start(0, this.currentTime);

    // Track time updater
    if (this.synthInterval) window.clearInterval(this.synthInterval);
    this.synthInterval = window.setInterval(() => {
      if (!this.isPlaying) return;
      this.currentTime += (0.05 * this.playbackRate);
      if (this.currentTime >= this.duration) {
        this.currentTime = 0;
      }
    }, 50);
  }
}

// Global Singleton Engine
export const audioEngine = new DJAudioEngine();
