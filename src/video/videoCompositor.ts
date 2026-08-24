// 60FPS Dual Deck Video Mixing & Procedural Visuals Compositor
import { VideoTransitionMode, VideoFXState } from '../types';

export class VideoCompositor {
  private masterCanvas: HTMLCanvasElement | null = null;
  private masterCtx: CanvasRenderingContext2D | null = null;

  // Offscreen deck canvas buffers
  private canvasA: HTMLCanvasElement;
  private ctxA: CanvasRenderingContext2D;
  private canvasB: HTMLCanvasElement;
  private ctxB: CanvasRenderingContext2D;

  // Video element references for user uploaded videos
  public videoElementA: HTMLVideoElement | null = null;
  public videoElementB: HTMLVideoElement | null = null;

  private animationFrameId: number | null = null;
  private timeA = 0;
  private timeB = 0;

  // Recorder
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  public isRecording = false;
  public recordingStartTime = 0;

  constructor() {
    this.canvasA = document.createElement('canvas');
    this.canvasA.width = 640;
    this.canvasA.height = 360;
    this.ctxA = this.canvasA.getContext('2d')!;

    this.canvasB = document.createElement('canvas');
    this.canvasB.width = 640;
    this.canvasB.height = 360;
    this.ctxB = this.canvasB.getContext('2d')!;
  }

  public setMasterCanvas(canvas: HTMLCanvasElement) {
    this.masterCanvas = canvas;
    this.masterCtx = canvas.getContext('2d', { alpha: false });
    this.masterCanvas.width = 640;
    this.masterCanvas.height = 360;
  }

  public getMasterCanvas(): HTMLCanvasElement | null {
    return this.masterCanvas;
  }

  public startRenderLoop(
    getDeckAState: () => {
      isPlaying: boolean;
      preset: string;
      bpm: number;
      time: number;
      vu: number;
      isScratching: boolean;
    },
    getDeckBState: () => {
      isPlaying: boolean;
      preset: string;
      bpm: number;
      time: number;
      vu: number;
      isScratching: boolean;
    },
    getMixerState: () => {
      crossfader: number; // -1 to +1
      transitionMode: VideoTransitionMode;
      videoFX: VideoFXState;
      masterVU: number;
    }
  ) {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    const render = () => {
      const stateA = getDeckAState();
      const stateB = getDeckBState();
      const mixer = getMixerState();

      if (stateA.isPlaying || stateA.isScratching) {
        this.timeA += 0.016 * (stateA.bpm / 128);
      }
      if (stateB.isPlaying || stateB.isScratching) {
        this.timeB += 0.016 * (stateB.bpm / 128);
      }

      // Render individual decks
      this.renderDeckVisual(this.ctxA, this.canvasA.width, this.canvasA.height, stateA.preset, this.timeA, stateA.vu, this.videoElementA, 'DECK A');
      this.renderDeckVisual(this.ctxB, this.canvasB.width, this.canvasB.height, stateB.preset, this.timeB, stateB.vu, this.videoElementB, 'DECK B');

      // Composite onto Master Canvas with Transition and FX
      if (this.masterCanvas && this.masterCtx) {
        this.compositeMaster(
          this.masterCtx,
          this.masterCanvas.width,
          this.masterCanvas.height,
          mixer.crossfader,
          mixer.transitionMode,
          mixer.videoFX,
          mixer.masterVU
        );
      }

      this.animationFrameId = requestAnimationFrame(render);
    };

    this.animationFrameId = requestAnimationFrame(render);
  }

  public stopRenderLoop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  // --- Deck Visual Generator ---
  private renderDeckVisual(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    preset: string,
    time: number,
    vu: number,
    videoEl: HTMLVideoElement | null,
    deckLabel: string
  ) {
    // If video element is loaded and ready, draw video frame
    if (videoEl && videoEl.readyState >= 2) {
      ctx.drawImage(videoEl, 0, 0, w, h);
      return;
    }

    // Procedural 60fps Visualizer Presets
    ctx.save();
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, w, h);

    const bassPulse = 1.0 + vu * 0.45;

    switch (preset) {
      case 'cyberpunk':
        this.drawCyberpunk(ctx, w, h, time, vu, bassPulse);
        break;
      case 'dubstep_tunnel':
        this.drawDubstepTunnel(ctx, w, h, time, vu, bassPulse);
        break;
      case 'sunset_groove':
        this.drawSunsetGroove(ctx, w, h, time, vu, bassPulse);
        break;
      case 'acid_techno':
        this.drawAcidTechno(ctx, w, h, time, vu, bassPulse);
        break;
      case 'hiphop_retro':
        this.drawHiphopRetro(ctx, w, h, time, vu, bassPulse);
        break;
      case 'nebula_rave':
        this.drawNebulaRave(ctx, w, h, time, vu, bassPulse);
        break;
      default:
        this.drawCyberpunk(ctx, w, h, time, vu, bassPulse);
    }

    // Deck HUD Stamp
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(10, 10, 80, 24);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = deckLabel === 'DECK A' ? '#38bdf8' : '#f43f5e';
    ctx.fillText(deckLabel, 18, 26);

    ctx.restore();
  }

  // 1. Cyberpunk Synthwave Grid & Neon Sun
  private drawCyberpunk(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, vu: number, pulse: number) {
    const horizon = h * 0.55;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#110022');
    sky.addColorStop(0.6, '#38004d');
    sky.addColorStop(1, '#ff0077');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    // Neon Sun
    const sunY = horizon - 20;
    const sunR = 48 * pulse;
    const sunGrad = ctx.createRadialGradient(w / 2, sunY, 5, w / 2, sunY, sunR);
    sunGrad.addColorStop(0, '#ffff00');
    sunGrad.addColorStop(0.5, '#ff007f');
    sunGrad.addColorStop(1, 'rgba(255, 0, 128, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w / 2, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Sun horizontal scan bars
    ctx.fillStyle = '#110022';
    for (let i = 0; i < 6; i++) {
      const barY = sunY - 10 + i * 8;
      ctx.fillRect(w / 2 - sunR, barY, sunR * 2, 2 + i * 0.8);
    }

    // Ground 3D Grid
    ctx.fillStyle = '#050014';
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 1.5;

    // Perspective lines radiating from center horizon
    const numLines = 16;
    for (let i = -numLines; i <= numLines; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2, horizon);
      ctx.lineTo(w / 2 + i * 60, h);
      ctx.stroke();
    }

    // Moving horizontal grid lines
    const offset = (t * 40) % 30;
    ctx.strokeStyle = '#ff00a0';
    for (let y = horizon; y < h; y += 15) {
      const dist = (y - horizon) / (h - horizon);
      const curvedY = horizon + Math.pow(dist, 1.8) * (h - horizon) + offset * dist;
      if (curvedY < h) {
        ctx.beginPath();
        ctx.moveTo(0, curvedY);
        ctx.lineTo(w, curvedY);
        ctx.stroke();
      }
    }
  }

  // 2. Dubstep Hyperspace Tunnel
  private drawDubstepTunnel(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, vu: number, pulse: number) {
    const cx = w / 2;
    const cy = h / 2;

    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, w / 2);
    bgGrad.addColorStop(0, '#3b0764');
    bgGrad.addColorStop(1, '#05020c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const rings = 12;
    for (let i = 0; i < rings; i++) {
      const ringT = (t * 2 + i / rings) % 1;
      const radius = Math.pow(ringT, 2.5) * (w * 0.65) * pulse;
      const sides = 6;
      const angleOffset = t * 0.8 + i * 0.2;

      ctx.strokeStyle = `hsl(${(t * 80 + i * 30) % 360}, 100%, 65%)`;
      ctx.lineWidth = 2 + ringT * 4;

      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const rad = angleOffset + (s / sides) * Math.PI * 2;
        const px = cx + Math.cos(rad) * radius;
        const py = cy + Math.sin(rad) * radius;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Bass starburst
    if (vu > 0.4) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.beginPath();
      ctx.arc(cx, cy, 30 * vu * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Ibiza Sunset Beach Groove
  private drawSunsetGroove(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, vu: number, pulse: number) {
    const horizon = h * 0.6;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.4, '#c026d3');
    sky.addColorStop(0.7, '#f97316');
    sky.addColorStop(1, '#facc15');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    // Glowing Sun
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(w / 2, horizon - 15, 38 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Ocean & water reflections
    const ocean = ctx.createLinearGradient(0, horizon, 0, h);
    ocean.addColorStop(0, '#7c2d12');
    ocean.addColorStop(0.5, '#431407');
    ocean.addColorStop(1, '#0c0a09');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, horizon, w, h - horizon);

    // Shimmering reflection bars
    for (let y = horizon; y < h; y += 4) {
      const dist = (y - horizon) / (h - horizon);
      const waveWidth = (50 + Math.sin(t * 3 + y * 0.2) * 30) * (1 - dist * 0.5);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.4 * (1 - dist)})`;
      ctx.fillRect(w / 2 - waveWidth / 2, y, waveWidth, 2);
    }

    // Palm tree silhouettes
    this.drawPalmTree(ctx, 60, horizon + 20, 0.9);
    this.drawPalmTree(ctx, w - 70, horizon + 20, 1.1, true);
  }

  private drawPalmTree(ctx: CanvasRenderingContext2D, x: number, baseY: number, scale: number, flip = false) {
    ctx.save();
    ctx.translate(x, baseY);
    if (flip) ctx.scale(-1, 1);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(15, -60, 30, -110);
    ctx.stroke();

    const topX = 30;
    const topY = -110;

    // Palm fronds
    ctx.lineWidth = 3;
    const angles = [-1.8, -1.2, -0.6, 0.2, 0.8, 1.4];
    angles.forEach(a => {
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      const endX = topX + Math.cos(a) * 45;
      const endY = topY + Math.sin(a) * 35;
      ctx.quadraticCurveTo(topX + Math.cos(a) * 25, topY - 15, endX, endY);
      ctx.stroke();
    });

    ctx.restore();
  }

  // 4. Acid Techno Laser Warehouse
  private drawAcidTechno(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, vu: number, pulse: number) {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    // Rave rotating lasers
    const numLasers = 8;
    for (let i = 0; i < numLasers; i++) {
      const angle = t * 1.5 + (i * Math.PI * 2) / numLasers;
      ctx.strokeStyle = i % 2 === 0 ? '#10b981' : '#06b6d4';
      ctx.lineWidth = 2 + vu * 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * w, cy + Math.sin(angle) * h);
      ctx.stroke();
    }

    // 3D Wireframe Cube
    const cubeSize = 50 * pulse;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 1.2);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.strokeRect(-cubeSize, -cubeSize, cubeSize * 2, cubeSize * 2);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#22d3ee';
    ctx.strokeRect(-cubeSize * 0.7, -cubeSize * 0.7, cubeSize * 1.4, cubeSize * 1.4);
    ctx.restore();
  }

  // 5. Hip-Hop Retro Vinyl & Cassette
  private drawHiphopRetro(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, vu: number, pulse: number) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1c1917');
    bg.addColorStop(1, '#0c0a09');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const r = 90 * pulse;

    // Spinning Vinyl Record
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Grooves
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1.5;
    for (let g = 35; g < r - 5; g += 8) {
      ctx.beginPath();
      ctx.arc(cx, cy, g, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Center Label
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fill();

    // Spindle Hole
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();

    // Equalizer bars at bottom
    const bars = 24;
    const barW = w / bars;
    for (let i = 0; i < bars; i++) {
      const barH = (Math.sin(t * 6 + i * 0.4) * 0.5 + 0.5) * h * 0.35 * (vu * 1.5 + 0.3);
      ctx.fillStyle = i < 16 ? '#eab308' : '#ef4444';
      ctx.fillRect(i * barW + 2, h - barH, barW - 4, barH);
    }
  }

  // 6. Nebula Festival Rave
  private drawNebulaRave(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, vu: number, pulse: number) {
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    // Cosmic Swirling Nebula
    for (let i = 0; i < 3; i++) {
      const grad = ctx.createRadialGradient(
        cx + Math.cos(t + i * 2) * 60,
        cy + Math.sin(t * 0.8 + i * 2) * 40,
        10,
        cx,
        cy,
        w * 0.6
      );
      grad.addColorStop(0, i === 0 ? 'rgba(168, 85, 247, 0.4)' : i === 1 ? 'rgba(236, 72, 153, 0.3)' : 'rgba(56, 189, 248, 0.3)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Swirling Particle Rings
    const particles = 32;
    for (let i = 0; i < particles; i++) {
      const angle = t * 1.2 + (i / particles) * Math.PI * 2;
      const dist = (40 + (i % 4) * 25) * pulse;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist * 0.6;

      ctx.fillStyle = `hsl(${(i * 20 + t * 50) % 360}, 100%, 75%)`;
      ctx.beginPath();
      ctx.arc(px, py, 3 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Master Video Compositor with Transitions & FX ---
  private compositeMaster(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    crossfader: number,
    mode: VideoTransitionMode,
    fx: VideoFXState,
    masterVU: number
  ) {
    const blend = (crossfader + 1) / 2; // 0 = 100% Deck A, 1 = 100% Deck B

    ctx.save();

    // 1. Draw Base Deck A
    ctx.drawImage(this.canvasA, 0, 0, w, h);

    // 2. Blend Deck B based on Transition Mode
    switch (mode) {
      case 'crossfade':
        ctx.globalAlpha = blend;
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.globalAlpha = 1.0;
        break;

      case 'wipe_left':
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w * blend, h);
        ctx.clip();
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.restore();
        break;

      case 'wipe_right':
        ctx.save();
        ctx.beginPath();
        ctx.rect(w * (1 - blend), 0, w * blend, h);
        ctx.clip();
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.restore();
        break;

      case 'iris_circle':
        ctx.save();
        ctx.beginPath();
        const maxR = Math.hypot(w / 2, h / 2);
        ctx.arc(w / 2, h / 2, maxR * blend, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.restore();
        break;

      case 'glitch_rgb':
        ctx.globalAlpha = blend;
        ctx.drawImage(this.canvasB, (Math.random() - 0.5) * 15 * blend, 0, w, h);
        ctx.globalAlpha = 1.0;
        break;

      case 'luma_add':
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = blend;
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1.0;
        break;

      case 'kaleidoscope':
        ctx.globalAlpha = blend;
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.globalAlpha = 1.0;
        // 4-quadrant mirror
        ctx.drawImage(this.masterCanvas!, 0, 0, w / 2, h / 2, w / 2, 0, w / 2, h / 2);
        break;

      case 'strobe_blend':
        if (Math.random() < blend) {
          ctx.drawImage(this.canvasB, 0, 0, w, h);
        }
        break;

      case 'pip_deck_b':
        // Deck A full, Deck B in small PiP window in top-right
        const pipW = w * 0.35;
        const pipH = h * 0.35;
        const pipX = w - pipW - 12;
        const pipY = 12;

        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 3;
        ctx.strokeRect(pipX - 1, pipY - 1, pipW + 2, pipH + 2);
        ctx.drawImage(this.canvasB, pipX, pipY, pipW, pipH);
        break;

      case 'pip_deck_a':
        // Deck B full, Deck A in small PiP window in top-left
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        const pipAW = w * 0.35;
        const pipAH = h * 0.35;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(11, 11, pipAW + 2, pipAH + 2);
        ctx.drawImage(this.canvasA, 12, 12, pipAW, pipAH);
        break;

      case 'split_vertical':
        ctx.save();
        ctx.beginPath();
        ctx.rect(w / 2, 0, w / 2, h);
        ctx.clip();
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.restore();
        // Dividing line
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(w / 2 - 1, 0, 2, h);
        break;

      case 'split_horizontal':
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, h / 2, w, h / 2);
        ctx.clip();
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.restore();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, h / 2 - 1, w, 2);
        break;

      default:
        ctx.globalAlpha = blend;
        ctx.drawImage(this.canvasB, 0, 0, w, h);
        ctx.globalAlpha = 1.0;
    }

    // 3. Master Video FX Processing
    if (fx.invert) {
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    }

    if (fx.strobe && Math.random() > 0.4) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillRect(0, 0, w, h);
    }

    if (fx.glitch) {
      for (let i = 0; i < 4; i++) {
        const sliceY = Math.random() * h;
        const sliceH = 10 + Math.random() * 25;
        const offset = (Math.random() - 0.5) * 30;
        ctx.drawImage(this.masterCanvas!, 0, sliceY, w, sliceH, offset, sliceY, w, sliceH);
      }
    }

    if (fx.scanlines) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1);
      }
    }

    if (fx.audioReactive && masterVU > 0.4) {
      // White border flash
      ctx.strokeStyle = `rgba(255, 255, 255, ${masterVU * 0.8})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(0, 0, w, h);
    }

    // 4. On-Screen Live Video DJ HUD Bar (Bottom)
    this.drawMasterHUD(ctx, w, h, crossfader, masterVU);

    ctx.restore();
  }

  private drawMasterHUD(ctx: CanvasRenderingContext2D, w: number, h: number, crossfader: number, masterVU: number) {
    const hudY = h - 26;
    ctx.fillStyle = 'rgba(10, 10, 15, 0.75)';
    ctx.fillRect(0, hudY, w, 26);

    // Crossfader indicator
    const barW = 100;
    const barX = w / 2 - barW / 2;
    ctx.fillStyle = '#27272a';
    ctx.fillRect(barX, hudY + 8, barW, 10);

    const thumbX = barX + ((crossfader + 1) / 2) * barW;
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(thumbX - 3, hudY + 5, 6, 16);

    // Master VU Meter Bars
    const vuW = 50;
    const vuH = 6;
    ctx.fillStyle = '#18181b';
    ctx.fillRect(12, hudY + 10, vuW, vuH);
    ctx.fillRect(w - vuW - 12, hudY + 10, vuW, vuH);

    const activeVuW = vuW * Math.min(1, masterVU * 1.5);
    ctx.fillStyle = masterVU > 0.8 ? '#ef4444' : masterVU > 0.5 ? '#f59e0b' : '#10b981';
    ctx.fillRect(12, hudY + 10, activeVuW, vuH);
    ctx.fillRect(w - vuW - 12 + (vuW - activeVuW), hudY + 10, activeVuW, vuH);

    // LIVE Indicator
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#22c55e';
    ctx.fillText('● LIVE MIX', w / 2 - 28, hudY - 6);
  }

  // --- Video & Audio Recording Pipeline ---
  public startRecording(audioStreamDest: MediaStreamAudioDestinationNode): boolean {
    if (!this.masterCanvas) return false;

    try {
      const canvasStream = this.masterCanvas.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioStreamDest.stream.getAudioTracks()
      ]);

      const options = { mimeType: 'video/webm; codecs=vp8,opus' };
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        this.mediaRecorder = new MediaRecorder(combinedStream);
      } else {
        this.mediaRecorder = new MediaRecorder(combinedStream, options);
      }

      this.recordedChunks = [];
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.recordedChunks.push(e.data);
        }
      };

      this.mediaRecorder.start(250); // timeslice 250ms
      this.isRecording = true;
      this.recordingStartTime = Date.now();
      return true;
    } catch (err) {
      console.error('Failed to start media recording', err);
      return false;
    }
  }

  public stopRecording(): Promise<Blob | null> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || !this.isRecording) {
        resolve(null);
        return;
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
        this.recordedChunks = [];
        this.isRecording = false;
        resolve(blob);
      };

      this.mediaRecorder.stop();
    });
  }
}

// Global Singleton Video Compositor
export const videoCompositor = new VideoCompositor();
