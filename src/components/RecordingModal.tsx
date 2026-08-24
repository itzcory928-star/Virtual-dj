import React, { useState } from 'react';
import { X, Download, Video, CheckCircle2, Play, Share2 } from 'lucide-react';

interface RecordingModalProps {
  videoBlob: Blob | null;
  onClose: () => void;
}

export const RecordingModal: React.FC<RecordingModalProps> = ({ videoBlob, onClose }) => {
  if (!videoBlob) return null;

  const videoUrl = URL.createObjectURL(videoBlob);
  const sizeMb = (videoBlob.size / (1024 * 1024)).toFixed(2);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `virtual-dj-mix-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      id="recording-preview-modal"
    >
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-950">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-red-500 flex items-center justify-center text-white">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white">DJ MIX RECORDING COMPLETE</h2>
              <p className="text-[10px] text-zinc-400">Captured Master Video + Dual Audio Streams</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Player */}
        <div className="p-4 flex flex-col gap-3">
          <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-zinc-800 shadow-inner">
            <video
              src={videoUrl}
              controls
              autoPlay
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex items-center justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800 text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Format: WebM (VP8 Video + Opus Audio)</span>
            </div>
            <span className="font-mono text-zinc-400 font-bold">{sizeMb} MB</span>
          </div>

          {/* Download & Close Buttons */}
          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={handleDownload}
              className="flex-1 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 active:scale-95 text-black font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <Download className="w-4 h-4" />
              DOWNLOAD VIDEO MIX
            </button>
            <button
              onClick={onClose}
              className="px-4 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs rounded-xl active:scale-95 transition-all"
            >
              DONE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
