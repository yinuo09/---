import React, { useState, useEffect, useRef } from 'react';
import { TreeScene } from './components/TreeScene';
import { Music, Volume2, VolumeX } from 'lucide-react';

// Royalty-free Christmas music URL (Kevin MacLeod - Jingle Bells)
const AUDIO_URL = "https://cdn.pixabay.com/audio/2022/11/22/audio_febc508520.mp3";

const App: React.FC = () => {
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio(AUDIO_URL);
    audioRef.current.loop = true;
    audioRef.current.volume = 0.5;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleStart = () => {
    setStarted(true);
    if (audioRef.current) {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
        audioRef.current.muted = !muted;
        setMuted(!muted);
    }
  };

  return (
    <div className="relative w-full h-screen bg-black text-white">
      {/* Background Audio Control */}
      {started && (
        <button 
            onClick={toggleMute}
            className="absolute bottom-6 right-6 z-50 p-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full transition-all"
        >
            {muted ? <VolumeX className="text-gold-400" /> : <Volume2 className="text-yellow-400" />}
        </button>
      )}

      {/* Main 3D Scene */}
      <TreeScene />

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full pointer-events-none p-8 flex flex-col items-center">
        <h1 className="text-4xl md:text-6xl text-center font-christmas tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-400 to-yellow-600 drop-shadow-[0_0_15px_rgba(255,215,0,0.5)]">
          MERRY CHRISTMAS
        </h1>
        <p className="mt-2 text-yellow-100/60 text-sm font-light tracking-widest uppercase">
          Interact with the Magic
        </p>
      </div>

      {/* Start Screen Overlay (To allow Auto-play audio compliance) */}
      {!started && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-700">
            <div className="text-center space-y-6 max-w-md px-6">
                <h2 className="text-3xl md:text-5xl font-christmas text-yellow-400">
                    Christmas Magic
                </h2>
                <p className="text-gray-300 font-light leading-relaxed">
                    Experience a digital winter wonderland made of pure geometry and gold.
                    <br/><br/>
                    <span className="text-yellow-500/80 text-sm">
                        Turn up your volume • Click & Hold to Scatter
                    </span>
                </p>
                <button 
                    onClick={handleStart}
                    className="group relative px-8 py-3 bg-transparent border border-yellow-500/50 text-yellow-400 font-serif text-lg tracking-widest hover:bg-yellow-500/10 hover:border-yellow-400 transition-all duration-300 rounded-sm"
                >
                    ENTER
                    <div className="absolute inset-0 bg-yellow-400/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
