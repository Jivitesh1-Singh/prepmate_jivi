export default function ActionButton({ 
  children, 
  onClick, 
  variant = 'primary', 
  disabled = false, 
  isLoading = false,
  className = '',
  style = {},
  type = 'button'
}) {
  const getButtonStyles = () => {
    const baseStyles = {
      border: 'none',
      padding: '0 28px',
      borderRadius: '999px',
      cursor: disabled ? 'not-allowed' : 'pointer',
      fontSize: '1rem',
      fontWeight: 700,
      lineHeight: 1,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '48px',
      boxSizing: 'border-box',
      margin: 0,
      opacity: disabled ? 0.6 : 1,
      ...style
    };

    switch (variant) {
      case 'primary':
        return {
          ...baseStyles,
          background: 'linear-gradient(135deg, #00c0ff 0%, #5c88ff 50%, #7c63ff 100%)',
          color: 'white',
          boxShadow: '0 10px 35px rgba(0, 157, 255, 0.35), inset 0 0 0 1px rgba(255,255,255,0.06)',
          transition: 'transform 300ms cubic-bezier(0.25, 1, 0.5, 1), box-shadow 300ms cubic-bezier(0.25, 1, 0.5, 1)'
        };
      case 'secondary':
        return {
          ...baseStyles,
          background: 'linear-gradient(135deg, #00bfff 0%, #00b4ff 45%, #009dff 100%)',
          color: 'white',
          boxShadow: '0 10px 35px rgba(0, 157, 255, 0.35), inset 0 0 0 1px rgba(255,255,255,0.06)',
          transition: 'transform 300ms cubic-bezier(0.25, 1, 0.5, 1), box-shadow 300ms cubic-bezier(0.25, 1, 0.5, 1), opacity 200ms cubic-bezier(0.25, 1, 0.5, 1)',
          backfaceVisibility: 'hidden',
          transform: 'translateZ(0)',
          willChange: 'transform, box-shadow'
        };
      case 'danger':
        return {
          ...baseStyles,
          backgroundColor: '#dc3545',
          color: 'white',
          padding: '8px 12px'
        };
      case 'cancel':
        return {
          ...baseStyles,
          background: '#ccc',
          color: '#333'
        };
      default:
        return baseStyles;
    }
  };

  const renderLabel = () => {
    if (isLoading) return 'Loading...';
    if (typeof children === 'string') {
      const sanitized = children
        .replace(/[\u0000-\u001F\u007F]/g, '') // remove control chars
        .replace(/\s+/g, ' ')
        .trim();
      return <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{sanitized}</span>;
    }
    return children;
  };

  return (
    <button 
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={className}
      style={getButtonStyles()}
    >
      {renderLabel()}
    </button>
  );
}
