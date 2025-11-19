import Navigation from './Navigation';

export default function PageLayout({ children, title, subtitle, disableHero = false, className = '' }) {
  return (
    <>
      <Navigation />
      <section id="mainCard" className={className}>
        {!disableHero && (
          <>
            {title && (
              <div id="intro">
                {title}
                {subtitle && (
                  <div id="msg">
                    <h4 style={{fontWeight: 200, fontStyle: 'italic'}}>
                      {subtitle}
                    </h4>
                  </div>
                )}
              </div>
            )}
            <div id="heroOverview" style={{
              textAlign: 'center',
              maxWidth: '760px',
              margin: '24px auto',
            }}>
              <p style={{
                fontStyle: 'italic',
                color: 'var(--muted-text, #bdb3b3)',
                lineHeight: '1.6',
                fontSize: '1.05rem',
              }}>
                Quick practice. Real confidence. What would you like to test today?
              </p>
            </div>
          </>
        )}
        {children}
      </section>
    </>
  );
}
