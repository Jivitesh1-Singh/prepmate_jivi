import { useEffect, useRef } from 'react';

export default function LoadingOverlay({ isVisible, message = 'Loading...' }) {
  const overlayRef = useRef(null);
  const textRef = useRef(null);

  useEffect(() => {
    if (overlayRef.current) {
      overlayRef.current.style.display = isVisible ? 'flex' : 'none';
    }
    if (textRef.current) {
      textRef.current.textContent = message;
    }
  }, [isVisible, message]);

  return (
    <div 
      id="loadingOverlay" 
      ref={overlayRef}
      style={{
        display: isVisible ? 'flex' : 'none',
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100%',
        height: '100%',
        background: 'rgba(0,0,0,0.8)',
        zIndex: '1001',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'column'
      }}
    >
      <div style={{ color: 'white', textAlign: 'center' }}>
        <div 
          className="spinner"
          style={{ 
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #3498db',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            margin: '0 auto 20px',
            animation: 'spin 2s linear infinite'
          }}
        ></div>
        <p id="loadingText" ref={textRef}>{message}</p>
      </div>
    </div>
  );
}
