export default function TabButton({ 
  children, 
  isActive, 
  onClick, 
  className = '' 
}) {
  return (
    <button 
      className={`tab-btn ${isActive ? 'active' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
