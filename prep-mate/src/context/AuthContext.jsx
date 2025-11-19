import { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../services/api';

// Create the AuthContext
const AuthContext = createContext();

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// AuthProvider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check if user is authenticated on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('prep_token');
        if (token) {
          // Verify token with backend
          const response = await auth.me();
          if (response.data && response.data.user) {
            setUser(response.data.user);
            setIsAuthenticated(true);
            // Store username for backward compatibility
            if (response.data.user.name) {
              localStorage.setItem('username', response.data.user.name);
            }
          } else {
            // Invalid token, clear it
            localStorage.removeItem('prep_token');
            localStorage.removeItem('username');
          }
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        // Clear invalid tokens
        localStorage.removeItem('prep_token');
        localStorage.removeItem('username');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Login function
  const login = async (email, password) => {
    try {
      setIsLoading(true);
      const response = await auth.login({ email, password });
      
      if (response.data && response.data.token) {
        // Store token
        localStorage.setItem('prep_token', response.data.token);
        
        // Store user data
        if (response.data.user) {
          setUser(response.data.user);
          setIsAuthenticated(true);
          
          // Store username for backward compatibility
          if (response.data.user.name) {
            localStorage.setItem('username', response.data.user.name);
          }
        }
        
        return { success: true, data: response.data };
      } else {
        throw new Error('No token received from server');
      }
    } catch (error) {
      console.error('Login failed:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  // Register function
  const register = async (name, email, password) => {
    try {
      setIsLoading(true);
      const response = await auth.register({ name, email, password });
      
      if (response.data && response.data.token) {
        // Store token
        localStorage.setItem('prep_token', response.data.token);
        
        // Store user data
        if (response.data.user) {
          setUser(response.data.user);
          setIsAuthenticated(true);
          
          // Store username for backward compatibility
          if (response.data.user.name) {
            localStorage.setItem('username', response.data.user.name);
          }
        }
        
        return { success: true, data: response.data };
      } else {
        throw new Error('No token received from server');
      }
    } catch (error) {
      console.error('Registration failed:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Registration failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = () => {
    // Clear all auth-related data
    localStorage.removeItem('prep_token');
    localStorage.removeItem('username');
    
    // Reset state
    setUser(null);
    setIsAuthenticated(false);
    
    // Redirect to signup page using window.location for now
    // TODO: Consider using a navigation callback from components
    window.location.href = '/signup';
  };

  // Update user profile
  const updateUser = (userData) => {
    setUser(prevUser => ({
      ...prevUser,
      ...userData
    }));
  };

  // Get current user info
  const getCurrentUser = () => {
    return user;
  };

  // Check if user has specific role or permission
  const hasRole = (role) => {
    return user?.role === role;
  };

  // Check if user has specific permission
  const hasPermission = (permission) => {
    return user?.permissions?.includes(permission) || false;
  };

  // Value object to provide to context consumers
  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateUser,
    getCurrentUser,
    hasRole,
    hasPermission,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
