import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ActionButton from '../components/ActionButton';
import styles from './Landing.module.css';
import { motion, useMotionValue, useTransform, useReducedMotion } from 'framer-motion';

export default function Landing() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const cardRef = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const prefersReducedMotion = useReducedMotion();

  const rotateX = useTransform(mouseY, [0, 1], [8, -8]);
  const rotateY = useTransform(mouseX, [0, 1], [-10, 10]);
  const glowOpacity = useTransform(mouseX, [0, 0.5, 1], [0.35, 0.6, 0.35]);

  useEffect(() => {
    // Apply dark theme
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
    
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleSignUp = () => {
    navigate('/signup');
  };

  const handleCtaClick = () => {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      window.scrollTo(0, 0);
    }
    setTimeout(() => navigate('/signup'), 300);
  };

  const easeOutQuart = [0.165, 0.84, 0.44, 1];
  const easeOutCubic = [0.215, 0.61, 0.355, 1];

  const sectionVariants = prefersReducedMotion ? {
    hidden: { opacity: 1 },
    show: { opacity: 1 }
  } : {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { duration: 0.6, ease: easeOutCubic } }
  };

  return (
    <main className={styles.page}>
      <motion.div className={styles.hero} aria-labelledby="hero-heading" initial="hidden" animate="show" variants={sectionVariants}>
        <div className={styles.bottomFade} aria-hidden="true" />
        <div className={styles.container + ' ' + styles.heroContent}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: easeOutQuart, delay: 0.05 }}
            className={styles.eyebrow}
          >
            <span className={styles.eyebrowDot} aria-hidden="true" />
            Precision interview prep
          </motion.div>
          <motion.h1
            id="hero-heading"
            className={styles.title}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: easeOutQuart, delay: 0.12 }}
          >
            Practice smarter. Prepare faster. Perform better.
          </motion.h1>
          <motion.p
            className={styles.subtitle}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: easeOutQuart, delay: 0.2 }}
          >
            PrepMate helps you master coding interviews with adaptive challenges, topic-wise insights, and personalized progress tracking, all in one workspace.
          </motion.p>
          <motion.div
            className={styles.heroCTA}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: easeOutQuart, delay: 0.28 }}
          >
            <ActionButton
              onClick={handleSignUp}
              className={styles.primaryButton}
              aria-label="Get started with PrepMate"
            >
              Get started																																																																																																	 
            </ActionButton>
          </motion.div>
        </div>

        <div className={styles.container}>
          <motion.div
            ref={cardRef}
            className={styles.glassCardWrapper}
            style={{}}
            onMouseMove={(e) => {
              const rect = cardRef.current.getBoundingClientRect();
              const px = (e.clientX - rect.left) / rect.width;
              const py = (e.clientY - rect.top) / rect.height;
              mouseX.set(px);
              mouseY.set(py);
            }}
            onMouseLeave={() => {
              mouseX.set(0.5);
              mouseY.set(0.5);
            }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: easeOutQuart, delay: 0.25 }}
          >
            <motion.div
              className={styles.glassCard}
              style={{ rotateX, rotateY }}
              role="img"
              aria-label="Floating 3D gradient glass card"
            >
              <img src="/assets/hero-mirror.png" alt="" className={styles.glassImage} loading="eager" />
              <motion.div className={styles.glassNoise} style={{ opacity: glowOpacity }} />
              <div className={styles.glassBorderLight} />
              <div className={styles.glassBadge}>AI-assisted, distraction-free</div>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      <motion.section className={styles.features} aria-label="Key features" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }} variants={sectionVariants}>
        <div className={styles.heroToFeaturesFade} aria-hidden="true" />
        <div className={styles.container}>
          <motion.div
            className={styles.sectionLabel}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            What Makes PrepMate Different?
          </motion.div>
          <motion.div
            className={styles.grid}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.25 }}
            variants={{
              hidden: { opacity: 1 },
              show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } }
            }}
          >
            {[{
              title: 'Why PrepMate?',
              text: 'PrepMate is your personalized interview preparation assistant, designed to make coding practice smarter and more effective.',
              accent: true
            }, {
              title: 'What You’ll Get',
              text: 'Topic-wise handpicked problems, mock interviews, progress tracking, and a distraction-free workspace.'
            }, {
              title: 'How It Works',
              text: 'Choose a topic, from Dynamic Programming to Graphs, and take short simulated interviews that adapt to your performance.'
            }, {
              title: 'Getting Started',
              text: 'Sign up today to begin practicing, or log in if you already have an account. Your prep journey starts instantly.',
              accent: true
            }].map((item, idx) => (
              <motion.article
                key={idx}
                variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.5, ease: easeOutCubic }}
                className={styles.card + (item.accent ? (' ' + styles.accent) : '')}
              >
                <h3 className={styles.cardTitle}>{item.title}</h3>
                <p className={styles.cardText}>{item.text}</p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </motion.section>

      <motion.section className={styles.cta} aria-label="Call to action" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }} variants={sectionVariants}>
        <div className={styles.ctaInline}>
          <div className={styles.ctaInlineText}>Ready to level up your prep?</div>
          <ActionButton
            onClick={handleCtaClick}
            className={styles.primaryButton}
            aria-label="Create your account"
          >
            <span className={styles.ctaButtonLabel}>Get started</span>
          </ActionButton>
        </div>
      </motion.section>
    </main>
  );
}
