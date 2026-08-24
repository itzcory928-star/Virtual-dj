import { Track } from '../types';

export const INITIAL_TRACKS: Track[] = [
  {
    id: 'track-1',
    title: 'Neon Horizon (Cyberpunk Drive)',
    artist: 'DJ Pulse X',
    genre: 'Synthwave / Electro',
    bpm: 128,
    key: '8A (Am)',
    duration: 180,
    visualPreset: 'cyberpunk',
    coverGradient: 'from-fuchsia-600 via-purple-600 to-cyan-500',
    color: '#06b6d4',
    waveformData: [
      0.2, 0.4, 0.6, 0.8, 0.9, 0.7, 0.85, 0.95, 0.6, 0.7, 0.9, 0.8, 0.4, 0.3, 0.6, 0.9,
      0.95, 1.0, 0.85, 0.9, 0.95, 0.8, 0.7, 0.9, 0.85, 0.6, 0.4, 0.5, 0.7, 0.85, 0.95, 0.75,
      0.8, 0.9, 1.0, 0.95, 0.7, 0.85, 0.9, 0.8, 0.6, 0.4, 0.3, 0.5, 0.8, 0.95, 0.9, 0.7
    ]
  },
  {
    id: 'track-2',
    title: 'Sub Zero Drop (Bass Anthem)',
    artist: 'Krypton 9',
    genre: 'Future Bass / Trap',
    bpm: 140,
    key: '4A (Fm)',
    duration: 195,
    visualPreset: 'dubstep_tunnel',
    coverGradient: 'from-amber-500 via-rose-600 to-purple-800',
    color: '#f43f5e',
    waveformData: [
      0.1, 0.2, 0.3, 0.5, 0.7, 0.9, 1.0, 0.95, 0.4, 0.2, 0.5, 0.9, 1.0, 0.95, 0.8, 0.7,
      0.9, 1.0, 0.95, 0.85, 0.6, 0.3, 0.2, 0.7, 0.95, 1.0, 0.9, 0.8, 0.6, 0.4, 0.8, 1.0,
      1.0, 0.9, 0.85, 0.7, 0.5, 0.3, 0.4, 0.8, 0.95, 1.0, 0.9, 0.75, 0.5, 0.3, 0.2, 0.1
    ]
  },
  {
    id: 'track-3',
    title: 'Ibiza Sunset Groove',
    artist: 'Sol Tropical',
    genre: 'Deep & Tropical House',
    bpm: 124,
    key: '11B (A)',
    duration: 210,
    visualPreset: 'sunset_groove',
    coverGradient: 'from-orange-500 via-amber-500 to-emerald-500',
    color: '#f59e0b',
    waveformData: [
      0.3, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.8, 0.75, 0.8, 0.85, 0.9, 0.7, 0.6, 0.7, 0.8,
      0.85, 0.8, 0.75, 0.8, 0.85, 0.9, 0.7, 0.6, 0.7, 0.8, 0.85, 0.8, 0.75, 0.8, 0.85, 0.9,
      0.75, 0.8, 0.85, 0.8, 0.75, 0.7, 0.65, 0.7, 0.75, 0.8, 0.75, 0.6, 0.5, 0.4, 0.3, 0.2
    ]
  },
  {
    id: 'track-4',
    title: 'Acid Velocity 303',
    artist: 'Rave Commander',
    genre: 'Peak-Time Techno',
    bpm: 134,
    key: '9A (Em)',
    duration: 240,
    visualPreset: 'acid_techno',
    coverGradient: 'from-emerald-500 via-teal-600 to-indigo-900',
    color: '#10b981',
    waveformData: [
      0.4, 0.6, 0.8, 0.85, 0.9, 0.95, 1.0, 0.95, 0.9, 0.85, 0.9, 0.95, 1.0, 0.9, 0.85, 0.9,
      0.95, 1.0, 0.95, 0.9, 0.85, 0.9, 0.95, 1.0, 0.9, 0.85, 0.9, 0.95, 1.0, 0.9, 0.85, 0.9,
      0.95, 1.0, 0.95, 0.9, 0.85, 0.9, 0.95, 1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2
    ]
  },
  {
    id: 'track-5',
    title: 'Brooklyn Gold Vinyl',
    artist: 'MC Cut Master',
    genre: 'Boom Bap / Hip-Hop',
    bpm: 92,
    key: '6A (Gm)',
    duration: 165,
    visualPreset: 'hiphop_retro',
    coverGradient: 'from-yellow-600 via-amber-700 to-neutral-900',
    color: '#eab308',
    waveformData: [
      0.3, 0.7, 0.4, 0.8, 0.5, 0.9, 0.6, 0.85, 0.3, 0.7, 0.4, 0.8, 0.5, 0.9, 0.6, 0.85,
      0.3, 0.7, 0.4, 0.8, 0.5, 0.9, 0.6, 0.85, 0.3, 0.7, 0.4, 0.8, 0.5, 0.9, 0.6, 0.85,
      0.3, 0.7, 0.4, 0.8, 0.5, 0.9, 0.6, 0.85, 0.3, 0.7, 0.4, 0.8, 0.4, 0.3, 0.2, 0.1
    ]
  },
  {
    id: 'track-6',
    title: 'Nebula Starlight Festival',
    artist: 'Aura Astral',
    genre: 'Melodic EDM / Trance',
    bpm: 130,
    key: '2B (F#)',
    duration: 220,
    visualPreset: 'nebula_rave',
    coverGradient: 'from-violet-600 via-pink-600 to-cyan-400',
    color: '#8b5cf6',
    waveformData: [
      0.2, 0.3, 0.5, 0.7, 0.8, 0.9, 0.95, 1.0, 0.6, 0.4, 0.7, 0.9, 1.0, 0.95, 0.8, 0.9,
      1.0, 0.95, 0.9, 0.85, 0.7, 0.85, 0.95, 1.0, 0.8, 0.6, 0.7, 0.9, 1.0, 0.95, 0.9, 0.8,
      0.9, 1.0, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.2, 0.1, 0.1, 0.1, 0.1
    ]
  }
];
