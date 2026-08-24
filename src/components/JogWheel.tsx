import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Disc3, Zap } from 'lucide-react';

interface JogWheelProps {
  deckId: 'A' | 'B';
  isPlaying: boolean;
  bpm: number;
  color: string;
  slipMode: boolean;
  onScratchStart: () => void;
  onScratchMove: (velocity: number) => void;
  onScratchEnd: () => void;
  onNudge: (amount: number) => void;
  trackTitle?: string;
}

export const JogWheel: React.FC<JogWheelProps> = ({
  deckId,
  isPlaying,
  bpm,
  color,
  slipMode,
  onScratchStart,
  onScratchMove,
  onScratchEnd,
  onNudge,
  trackTitle = 'No Track',
}) => {
  const wheelRef = useRef<HTMLDivElement>(null);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [isTouched, setIsTouched] = useState(false);
  const lastAngleRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(Date.now());
  const velocityRef = useRef<number>(0);

  // Rotation animation when playing and not touched
  useEffect(() => {
    let animId: number;
    const rps = bpm / 60 / 2; // Revolutions per second based on BPM

    const tick = () => {
      if (isPlaying && !isTouched) {
        setRotationAngle((prev) => (prev + rps * 360 * 0.016) % 360);
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, bpm, isTouched]);

  const getAngleFromCenter = useCallback((clientX: number, clientY: number): number => {
    if (!wheelRef.current) return 0;
    const rect = wheelRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let rad = Math.atan2(dy, dx);
    let deg = (rad * 180) / Math.PI;
    if (deg < 0) deg += 360;
    return deg;
  }, []);

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    setIsTouched(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const angle = getAngleFromCenter(clientX, clientY);
    lastAngleRef.current = angle;
    lastTimeRef.current = Date.now();
    velocityRef.current = 0;

    if (navigator.vibrate) navigator.vibrate(15);
    onScratchStart();
  };

  const handleTouchMove = useCallback((e: TouchEvent | MouseEvent) => {
    if (!isTouched || lastAngleRef.current === null) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;

    const currentAngle = getAngleFromCenter(clientX, clientY);
    let deltaAngle = currentAngle - lastAngleRef.current;

    // Handle 0/360 wrap-around
    if (deltaAngle > 180) deltaAngle -= 360;
    if (deltaAngle < -180) deltaAngle += 360;

    const now = Date.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    const velocity = (deltaAngle / dt) * 12; // normalized scratch velocity

    velocityRef.current = velocity;
    setRotationAngle((prev) => (prev + deltaAngle) % 360);

    onScratchMove(velocity);

    lastAngleRef.current = currentAngle;
    lastTimeRef.current = now;
  }, [isTouched, getAngleFromCenter, onScratchMove]);

  const handleTouchEnd = useCallback(() => {
    if (!isTouched) return;
    setIsTouched(false);
    lastAngleRef.current = null;
    onScratchEnd();
    if (navigator.vibrate) navigator.vibrate(10);
  }, [isTouched, onScratchEnd]);

  useEffect(() => {
    if (isTouched) {
      window.addEventListener('mousemove', handleTouchMove);
      window.addEventListener('mouseup', handleTouchEnd);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd);
    }
    return () => {
      window.removeEventListener('mousemove', handleTouchMove);
      window.removeEventListener('mouseup', handleTouchEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isTouched, handleTouchMove, handleTouchEnd]);

  return (
    <div className="relative flex flex-col items-center justify-center select-none" id={`jogwheel-container-${deckId}`}>
      {/* Outer Pitch Bend Rim */}
      <div
        ref={wheelRef}
        onMouseDown={handleTouchStart}
        onTouchStart={handleTouchStart}
        className={`relative w-44 h-44 sm:w-52 sm:h-52 rounded-full cursor-grab active:cursor-grabbing p-2.5 transition-shadow duration-200 ${
          isTouched ? 'ring-4 shadow-xl' : 'shadow-lg'
        }`}
        style={{
          background: 'radial-gradient(circle, #27272a 0%, #18181b 70%, #09090b 100%)',
          boxShadow: isTouched
            ? `0 0 25px ${color}88, inset 0 0 15px rgba(0,0,0,0.9)`
            : '0 8px 20px rgba(0,0,0,0.6), inset 0 0 10px rgba(0,0,0,0.8)',
        }}
        id={`jogwheel-${deckId}`}
      >
        {/* Outer Strobe Bezel Marks */}
        <div className="absolute inset-1 rounded-full border border-zinc-700/50 pointer-events-none flex items-center justify-center">
          {Array.from({ length: 36 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-0.5 h-1.5 bg-zinc-600/70"
              style={{
                transform: `rotate(${i * 10}deg) translateY(-${deckId === 'A' ? '82' : '82'}px)`,
              }}
            />
          ))}
        </div>

        {/* Rotating Vinyl Platter */}
        <div
          className="w-full h-full rounded-full relative flex items-center justify-center overflow-hidden"
          style={{
            transform: `rotate(${rotationAngle}deg)`,
            background: `radial-gradient(circle, #18181b 30%, #09090b 70%, #000000 100%)`,
          }}
        >
          {/* Vinyl Microgrooves */}
          <div className="absolute inset-2 rounded-full border border-zinc-800/80 pointer-events-none" />
          <div className="absolute inset-5 rounded-full border border-zinc-700/40 pointer-events-none" />
          <div className="absolute inset-8 rounded-full border border-zinc-800/90 pointer-events-none" />
          <div className="absolute inset-11 rounded-full border border-zinc-700/50 pointer-events-none" />

          {/* Vinyl Light Sheen / Reflection highlight */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none opacity-20"
            style={{
              background: 'conic-gradient(from 0deg, transparent 0deg, white 60deg, transparent 120deg, transparent 180deg, white 240deg, transparent 300deg)',
            }}
          />

          {/* Center Turntable Label */}
          <div
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center text-center p-2 relative shadow-inner z-10"
            style={{
              background: deckId === 'A' ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'linear-gradient(135deg, #e11d48, #be123c)',
            }}
          >
            {/* Center Spindle Hole */}
            <div className="w-4 h-4 rounded-full bg-zinc-950 border-2 border-zinc-400/80 mb-0.5 shadow-md flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-zinc-200" />
            </div>

            <span className="text-[10px] sm:text-xs font-black text-white tracking-wider uppercase drop-shadow">
              DECK {deckId}
            </span>
            <span className="text-[8px] font-bold text-white/90 truncate max-w-[65px]">
              {Math.round(bpm)} BPM
            </span>

            {/* Position Marker Stripe on Center */}
            <div className="absolute top-1 w-1.5 h-4 bg-white rounded-full shadow-sm" />
          </div>
        </div>

        {/* Touch / Scratch Active Ring Glow */}
        {isTouched && (
          <div
            className="absolute inset-0 rounded-full border-2 pointer-events-none animate-pulse"
            style={{ borderColor: color }}
          />
        )}
      </div>

      {/* Jog Wheel Bottom Controls & Status */}
      <div className="flex items-center justify-between w-full mt-2 px-1">
        {/* Nudge - */}
        <button
          onClick={() => {
            onNudge(-0.03);
            if (navigator.vibrate) navigator.vibrate(10);
          }}
          className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 text-[10px] font-bold rounded border border-zinc-700 active:scale-95 transition-all"
          title="Pitch Bend -"
          id={`btn-nudge-minus-${deckId}`}
        >
          - BEND
        </button>

        {/* Mode indicator */}
        <div className="flex items-center gap-1">
          {slipMode && (
            <span className="flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40">
              <Zap className="w-2.5 h-2.5" /> SLIP
            </span>
          )}
          <span
            className={`text-[9px] font-bold px-2 py-0.5 rounded ${
              isTouched
                ? 'bg-red-500/30 text-red-300 border border-red-500/50'
                : isPlaying
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
            }`}
          >
            {isTouched ? 'VINYL SCRATCH' : isPlaying ? 'PLAYING' : 'READY'}
          </span>
        </div>

        {/* Nudge + */}
        <button
          onClick={() => {
            onNudge(0.03);
            if (navigator.vibrate) navigator.vibrate(10);
          }}
          className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 text-[10px] font-bold rounded border border-zinc-700 active:scale-95 transition-all"
          title="Pitch Bend +"
          id={`btn-nudge-plus-${deckId}`}
        >
          + BEND
        </button>
      </div>
    </div>
  );
};
