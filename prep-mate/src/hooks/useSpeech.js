import { useEffect, useRef, useState } from 'react';

/**
 * Custom hook for Web Speech API integration
 * Provides speech-to-text functionality with interim and final transcripts
 */
export default function useSpeech({ lang = 'en-US', interim = true, shouldListen = false }) {
  const recogRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [finalText, setFinalText] = useState('');
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(false);
  const shouldListenRef = useRef(shouldListen);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      setError('Speech recognition not supported in this browser');
      return;
    }

    setIsSupported(true);
    recogRef.current = new SpeechRecognition();
    recogRef.current.interimResults = interim;
    recogRef.current.lang = lang;
    recogRef.current.continuous = true; // Keep listening continuously

    recogRef.current.onresult = (e) => {
      let interim = '';
      let final = '';

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          final += transcript + ' ';
        } else {
          interim += transcript;
        }
      }

      if (final) {
        setFinalText(prev => (prev + ' ' + final).trim());
        setInterimText('');
      } else if (interim) {
        setInterimText(interim);
      }
    };

    recogRef.current.onerror = (err) => {
      console.error('Speech recognition error:', err);
      setError(err.error);
      setListening(false);
      
      // Handle specific error types
      if (err.error === 'not-allowed') {
        setError('Microphone permission denied');
      } else if (err.error === 'no-speech') {
        setError('No speech detected');
      } else if (err.error === 'aborted') {
        setError(null); // User stopped, not an error
      } else {
        setError(`Speech recognition error: ${err.error}`);
      }
    };

    recogRef.current.onend = () => {
      // Only restart if user wants to keep listening (sticky toggle)
      if (shouldListenRef.current && recogRef.current) {
        try {
          recogRef.current.start();
          setListening(true);
        } catch (err) {
          // Recognition might already be starting, ignore
          console.log('Recognition restart:', err.message);
        }
      } else {
        setListening(false);
      }
    };

    return () => {
      if (recogRef.current) {
        try {
          recogRef.current.stop();
        } catch (e) {
          // Ignore errors on cleanup
        }
        recogRef.current.onresult = null;
        recogRef.current.onerror = null;
        recogRef.current.onend = null;
      }
    };
  }, [lang, interim]);

  // Update shouldListen ref when prop changes
  useEffect(() => {
    shouldListenRef.current = shouldListen;
  }, [shouldListen]);

  const start = () => {
    if (!recogRef.current || !isSupported) return;
    
    try {
      shouldListenRef.current = true;
      setError(null);
      setInterimText('');
      recogRef.current.start();
      setListening(true);
    } catch (err) {
      console.error('Error starting speech recognition:', err);
      setError('Failed to start recording');
      setListening(false);
      shouldListenRef.current = false;
    }
  };

  const stop = () => {
    if (!recogRef.current) return;
    
    try {
      shouldListenRef.current = false; // Prevent restart
      recogRef.current.stop();
      setListening(false);
    } catch (err) {
      console.error('Error stopping speech recognition:', err);
      setListening(false);
      shouldListenRef.current = false;
    }
  };

  const reset = () => {
    setFinalText('');
    setInterimText('');
    setError(null);
  };

  return { 
    listening, 
    interimText, 
    finalText, 
    error,
    isSupported,
    start, 
    stop, 
    reset,
    setFinalText, 
    setInterimText 
  };
}
