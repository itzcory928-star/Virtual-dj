import React, { useState } from 'react';
import { X, Music, Search, Play, Pause, Disc, Upload, Sparkles, Filter } from 'lucide-react';
import { Track } from '../types';
import { INITIAL_TRACKS } from '../data/tracks';

interface TrackBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadTrack: (deckId: 'A' | 'B', track: Track) => void;
  onUploadFile: (deckId: 'A' | 'B', file: File) => void;
}

export const TrackBrowserModal: React.FC<TrackBrowserModalProps> = ({
  isOpen,
  onClose,
  onLoadTrack,
  onUploadFile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);

  if (!isOpen) return null;

  const genres = ['all', 'Synthwave / Electro', 'Future Bass / Trap', 'Deep & Tropical House', 'Peak-Time Techno', 'Boom Bap / Hip-Hop', 'Melodic EDM / Trance'];

  const filteredTracks = INITIAL_TRACKS.filter((track) => {
    const matchesSearch =
      track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.bpm.toString().includes(searchQuery);

    const matchesGenre = selectedGenre === 'all' || track.genre === selectedGenre;

    return matchesSearch && matchesGenre;
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      id="track-browser-modal"
    >
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-950">
          <div className="flex items-center gap-2">
            <Music className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-sm sm:text-base font-black text-white">DJ MUSIC & VIDEO LIBRARY</h2>
              <p className="text-[10px] text-zinc-400">Select club track or load custom video/audio</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Genre Filters */}
        <div className="p-3 border-b border-zinc-800 bg-zinc-950/60 flex flex-col gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tracks, artists, BPM..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {genres.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGenre(g)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 transition-all ${
                  selectedGenre === g
                    ? 'bg-cyan-500 text-black'
                    : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {g === 'all' ? 'ALL GENRES' : g}
              </button>
            ))}
          </div>
        </div>

        {/* Tracks List */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {filteredTracks.map((track) => (
            <div
              key={track.id}
              className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-zinc-700 transition-colors"
            >
              {/* Track Info */}
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg bg-gradient-to-tr ${track.coverGradient} flex items-center justify-center text-white shadow shrink-0 font-bold text-xs`}
                >
                  <Disc className="w-5 h-5 animate-spin [animation-duration:12s]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-white truncate">{track.title}</h4>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {track.artist} • <span className="text-cyan-400">{track.genre}</span>
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 bg-zinc-800 rounded text-amber-300">
                      {track.bpm} BPM
                    </span>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 bg-zinc-800 rounded text-rose-300">
                      KEY: {track.key}
                    </span>
                    <span className="text-[9px] font-mono text-zinc-500">
                      PRESET: {track.visualPreset.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Load Deck Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    onLoadTrack('A', track);
                    onClose();
                  }}
                  className="flex-1 sm:flex-none px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-400 text-black text-xs font-black rounded-lg transition-all active:scale-95 shadow"
                >
                  LOAD TO A
                </button>
                <button
                  onClick={() => {
                    onLoadTrack('B', track);
                    onClose();
                  }}
                  className="flex-1 sm:flex-none px-3 py-1.5 bg-rose-600 hover:bg-rose-500 active:bg-rose-400 text-white text-xs font-black rounded-lg transition-all active:scale-95 shadow"
                >
                  LOAD TO B
                </button>
              </div>
            </div>
          ))}

          {/* Custom File Upload Box */}
          <div className="mt-2 p-4 border-2 border-dashed border-zinc-700 hover:border-cyan-500 rounded-xl bg-zinc-950/50 flex flex-col items-center justify-center text-center gap-2">
            <Upload className="w-6 h-6 text-zinc-400" />
            <div>
              <p className="text-xs font-bold text-white">Upload Your Own Audio / Video File</p>
              <p className="text-[10px] text-zinc-400">Supports MP4, WebM, MP3, WAV, AAC</p>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <label className="cursor-pointer px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-cyan-400 text-xs font-bold rounded-lg border border-zinc-700 active:scale-95 transition-all">
                LOAD TO A
                <input
                  type="file"
                  accept="audio/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      onUploadFile('A', e.target.files[0]);
                      onClose();
                    }
                  }}
                />
              </label>
              <label className="cursor-pointer px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-rose-400 text-xs font-bold rounded-lg border border-zinc-700 active:scale-95 transition-all">
                LOAD TO B
                <input
                  type="file"
                  accept="audio/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      onUploadFile('B', e.target.files[0]);
                      onClose();
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
