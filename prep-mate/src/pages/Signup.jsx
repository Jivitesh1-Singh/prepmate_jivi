import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageLayout from '../components/PageLayout';
import TabButton from '../components/TabButton';
import ActionButton from '../components/ActionButton';
import styles from './Signup.module.css';

export default function Signup() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('register');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated: userIsAuthenticated, login, register } = useAuth();

  // Check if user is already authenticated
  useEffect(() => {
    // Apply dark theme
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
    
    if (userIsAuthenticated) {
      navigate('/dashboard');
    }
  }, [userIsAuthenticated, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = (isLogin = false) => {
    const newErrors = {};
    
    if (!isLogin && !formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (!isLogin && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (!validateForm(false)) {
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const result = await register(formData.name.trim(), formData.email.trim(), formData.password);
      
      if (result.success) {
        // Success - AuthContext will handle redirect
        setFormData({ name: '', email: '', password: '' });
      } else {
        setErrors({ general: result.error || 'Registration failed' });
      }
    } catch (error) {
      setErrors({ general: error.message || 'Registration failed' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!validateForm(true)) {
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const result = await login(formData.email.trim(), formData.password);
      
      if (result.success) {
        // Success - AuthContext will handle redirect
        setFormData({ name: '', email: '', password: '' });
      } else {
        setErrors({ general: result.error || 'Login failed' });
      }
    } catch (error) {
      setErrors({ general: error.message || 'Login failed' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    setErrors({}); // Clear errors when switching tabs
    setFormData({ name: '', email: '', password: '' }); // Clear form data
  };

  const handleBackToHome = () => {
    navigate('/');
  };

  return (
    <section className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          PrepMate <sup style={{fontSize: '1.4rem'}}>&copy;</sup>
        </div>

        <div className={styles.tabs}>
          <TabButton 
            isActive={activeTab === 'register'}
            onClick={() => handleTabClick('register')}
          >
            Sign Up
          </TabButton>
          <TabButton 
            isActive={activeTab === 'login'}
            onClick={() => handleTabClick('login')}
          >
            Log In
          </TabButton>
        </div>

        {/* Registration Form */}
        <div className={styles.tabContent} style={{ display: activeTab === 'register' ? 'block' : 'none' }}>
          <div className={styles.subtitle}>
            <h4>Start your interview preparation journey</h4>
          </div>
          
          {errors.general && (
            <div className={styles.errorMessage}>{errors.general}</div>
          )}
          
          <form onSubmit={handleRegister}>
            <div className={styles.inputGroup}>
              <label htmlFor="reg_name">Full Name</label>
              <input 
                type="text" 
                id="reg_name" 
                name="name" 
                value={formData.name}
                onChange={handleInputChange}
                required 
              />
              {errors.name && <span className="field-error" style={{ color: 'red', fontSize: '0.8em' }}>{errors.name}</span>}
            </div>
            
            <div className={styles.inputGroup}>
              <label htmlFor="reg_email">Email</label>
              <input 
                type="email" 
                id="reg_email" 
                name="email" 
                value={formData.email}
                onChange={handleInputChange}
                required 
              />
              {errors.email && <span className="field-error" style={{ color: 'red', fontSize: '0.8em' }}>{errors.email}</span>}
            </div>
            
            <div className={styles.inputGroup}>
              <label htmlFor="reg_password">Password</label>
              <input 
                type="password" 
                id="reg_password" 
                name="password" 
                value={formData.password}
                onChange={handleInputChange}
                required 
              />
              {errors.password && <span className="field-error" style={{ color: 'red', fontSize: '0.8em' }}>{errors.password}</span>}
            </div>
            
            <ActionButton 
              type="submit" 
              className={styles.authBtn} 
              disabled={isLoading}
              isLoading={isLoading}
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </ActionButton>
          </form>
        </div>

        {/* Login Form */}
        <div className={styles.tabContent} style={{ display: activeTab === 'login' ? 'block' : 'none' }}>
          <div className={styles.subtitle}>
            <h4>Welcome back to PrepMate</h4>
          </div>
          
          {errors.general && (
            <div className={styles.errorMessage}>{errors.general}</div>
          )}
          
          <form onSubmit={handleLogin}>
            <div className={styles.inputGroup}>
              <label htmlFor="login_email">Email</label>
              <input 
                type="email" 
                id="login_email" 
                name="email" 
                value={formData.email}
                onChange={handleInputChange}
                required 
              />
              {errors.email && <span className="field-error" style={{ color: 'red', fontSize: '0.8em' }}>{errors.email}</span>}
            </div>
            
            <div className={styles.inputGroup}>
              <label htmlFor="login_password">Password</label>
              <input 
                type="password" 
                id="login_password" 
                name="password" 
                value={formData.password}
                onChange={handleInputChange}
                required 
              />
              {errors.password && <span className="field-error" style={{ color: 'red', fontSize: '0.8em' }}>{errors.password}</span>}
            </div>
            
            <ActionButton 
              type="submit" 
              className={styles.authBtn} 
              disabled={isLoading}
              isLoading={isLoading}
            >
              {isLoading ? 'Logging In...' : 'Log In'}
            </ActionButton>
          </form>
        </div>
        
        <div className={styles.backLink}><a href="#" onClick={handleBackToHome}>Back to Home</a></div>
      </div>
    </section>
  );
}
