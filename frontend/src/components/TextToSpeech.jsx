/**
 * TextToSpeech — uses browser Web Speech API to read text aloud.
 */

import { useState, useRef } from 'react';
import { HiOutlineVolumeUp, HiOutlinePause, HiOutlineStop } from 'react-icons/hi';

export default function TextToSpeech({ text }) {
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const utterRef = useRef(null);

  if (!('speechSynthesis' in window)) {
    return null; // Browser doesn't support TTS
  }

  const speak = () => {
    if (!text) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 5000)); // Limit length
    utter.rate = 0.95;
    utter.pitch = 1;
    utter.onend = () => { setSpeaking(false); setPaused(false); };
    utter.onerror = () => { setSpeaking(false); setPaused(false); };
    utterRef.current = utter;

    window.speechSynthesis.speak(utter);
    setSpeaking(true);
    setPaused(false);
  };

  const togglePause = () => {
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };

  return (
    <div className="flex items-center gap-2">
      {!speaking ? (
        <button
          onClick={speak}
          className="btn btn-secondary text-xs py-1.5 px-3"
          disabled={!text}
        >
          <HiOutlineVolumeUp size={14} /> Read Aloud
        </button>
      ) : (
        <>
          <button onClick={togglePause} className="btn btn-secondary text-xs py-1.5 px-3">
            <HiOutlinePause size={14} /> {paused ? 'Resume' : 'Pause'}
          </button>
          <button onClick={stop} className="btn btn-danger text-xs py-1.5 px-3">
            <HiOutlineStop size={14} /> Stop
          </button>
        </>
      )}
    </div>
  );
}
