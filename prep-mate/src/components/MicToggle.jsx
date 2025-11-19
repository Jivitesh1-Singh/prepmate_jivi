import './MicToggle.css';

/**
 * Apple-style toggle switch for microphone control
 */
export function MicToggle({ listening, onToggle, disabled }) {
  return (
    <button
      className={`mic-toggle ${listening ? 'on' : 'off'} ${disabled ? 'disabled' : ''}`}
      role="switch"
      aria-checked={listening}
      aria-label={listening ? 'Turn mic off' : 'Turn mic on'}
      onClick={() => onToggle(!listening)}
      disabled={disabled}
      type="button"
    >
      <div className="track">
        <div className="thumb" />
      </div>
    </button>
  );
}
