export default function InfoCard({ title, children, className = '', animationClass = '' }) {
  return (
    <div id="infoCard" className={`${className} ${animationClass}`}>
      {title && <h3>{title}</h3>}
      {children}
    </div>
  );
}
