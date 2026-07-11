import { useState, useEffect, useRef } from 'react'
import './App.css'

function App() {
  const [text, setText] = useState("");
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);

  // 1. Load available browser voices on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);
      
      const defaultVoice = 
        availableVoices.find(v => v.lang.startsWith('id')) || 
        availableVoices.find(v => v.lang.startsWith('en')) || 
        availableVoices[0];
        
      if (defaultVoice) setSelectedVoice(defaultVoice.name);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const speakText = (textToSpeak, setGlobalPlayingState = false) => {
    if (!window.speechSynthesis || !textToSpeak.trim()) return;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    
    // Apply selected voice AND language
    const voiceObj = voices.find(v => v.name === selectedVoice);
    if (voiceObj) {
      utterance.voice = voiceObj;
      utterance.lang = voiceObj.lang; // <-- THIS is the crucial fix for Android
    }

    if (setGlobalPlayingState) {
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      setIsPlaying(true);
    }

    window.speechSynthesis.speak(utterance);
  };

  const handleSpeakFullText = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    speakText(text, true);
  };

  // 2. Handle Text Change & Detect Space/Period (Safe for Android & Desktop)
  const handleTextChange = (e) => {
    const newValue = e.target.value;
    setText(newValue);

    // nativeEvent.data reads the actual character inserted (works perfectly on mobile IMEs)
    const lastCharInserted = e.nativeEvent.data;

    if (lastCharInserted === ' ' || lastCharInserted === '.') {
      const trimmedText = newValue.trim();
      if (!trimmedText) return;

      const cleanedText = trimmedText.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "");
      const words = cleanedText.split(/\s+/);
      const lastWord = words[words.length - 1];

      if (lastWord) {
        speakText(lastWord, false);
      }
    }
  };

  // 3. Keep onKeyDown ONLY for the Enter key (Desktop convenience)
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSpeakFullText();
    }
  };

  const unlockAudio = () => {
    if (isAudioUnlocked || !window.speechSynthesis) return;
    
    // Speak an empty utterance to unlock the engine on iOS
    const unlockUtterance = new SpeechSynthesisUtterance("");
    window.speechSynthesis.speak(unlockUtterance);
    
    setIsAudioUnlocked(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[url('https://images.unsplash.com/photo-1506744038136-46273834b3fb')] bg-cover bg-center">
      <div className="flex justify-center items-center w-full min-h-screen border bg-white/50 p-4 sm:p-8 backdrop-blur-sm">
        <div className='text-center w-full sm:w-[80%] md:w-[60%] lg:w-[50%] max-w-xl'>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Speaking Assistant</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">Type your message. Press Spacebar or Period (.) to hear words instantly.</p>
          
          <div className='mt-4'>
            <textarea
              name="speech-text"
              id="speech-text"
              rows={4}
              className="block w-full rounded-md bg-white/60 border border-gray-300 px-3 py-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-sm sm:text-base text-gray-900 placeholder-gray-500 resize-y"
              placeholder="Type your sentences..."
              value={text}
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              onClick={unlockAudio}       // Unlocks on tap (Desktop/Mobile)
              onTouchStart={unlockAudio}  // Unlocks on touch (iOS)
            ></textarea>
          </div>

          {voices.length > 0 && (
            <div className="mt-4 text-left">
              <label htmlFor="voice-select" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                Choose Voice Engine
              </label>
              <select
                id="voice-select"
                className="w-full p-2.5 border border-gray-300 rounded-md bg-white/60 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-gray-700 shadow-sm"
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
              >
                {voices.map((voice) => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className='mt-5'>
            <button
              onClick={handleSpeakFullText}
              disabled={!text.trim() || isPlaying}
              className="w-full px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-md shadow transition disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              {isPlaying ? 'Reading Paragraph...' : 'Read Whole Paragraph (Enter)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;