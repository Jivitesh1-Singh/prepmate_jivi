import { useEffect } from 'react';
import useSpeech from '../hooks/useSpeech';
import './MicRecorder.css';

/**
 * MicRecorder component for speech-to-text input
 * Provides microphone controls with interim and final transcripts
 */
export default function MicRecorder({ 
  onTranscriptChange, 
  disabled = false,
  lang = 'en-US'
}) {
  const { 
    listening, 
    interimText, 
    finalText, 
    error, 
    isSupported,
    start, 
    stop, 
    reset 
  } = useSpeech({ lang });

  // Notify parent of transcript changes
  useEffect(() => {
    if (finalText || interimText) {
      const combinedText = finalText + (interimText ? ' ' + interimText : '');
      onTranscriptChange?.(combinedText, !!finalText);
    }
  }, [finalText, interimText, onTranscriptChange]);

  const handleToggle = () => {
    if (listening) {
      stop();
    } else {
      reset();
      start();
    }
  };

  if (!isSupported) {
    return (
      <div className="mic-recorder-container">
        <button
          className="mic-button mic-button-disabled"
          disabled
          aria-label="Speech recognition not supported"
          title="Speech recognition not supported in this browser"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </button>
        <span className="mic-status">Not supported</span>
      </div>
    );
  }

  return (
    <div className="mic-recorder-container">
      <button
        className={`mic-button ${listening ? 'mic-button-listening' : ''} ${disabled ? 'mic-button-disabled' : ''}`}
        onClick={handleToggle}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? 'Stop recording' : 'Start recording'}
        title={listening ? 'Click to stop recording' : 'Click to start recording'}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill={listening ? '#ff4444' : 'currentColor'} stroke="currentColor" strokeWidth="2">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
        {listening && <span className="mic-pulse-ring"></span>}
      </button>
      
      {listening && (
        <span className="mic-status mic-status-listening">
          Recording... click to stop
        </span>
      )}
      
      {error && (
        <span className="mic-status mic-status-error" role="alert">
          {error}
        </span>
      )}
      
      {interimText && !error && (
        <div className="interim-transcript-chip">
          Interim: {interimText}
        </div>
      )}
    </div>
  );
}
