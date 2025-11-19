import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navigation() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  // Apply dark theme on mount
  useEffect(() => {
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
  }, []);

  const handleDashboard = () => {
    navigate('/dashboard');
  };

  const handleHistory = () => {
    navigate('/history');
  };

  const handleProfile = () => {
    navigate('/profile');
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <nav>
      <div>
        <button onClick={handleDashboard}>Dashboard</button>
      </div>
      <div>
        <button onClick={handleHistory}>History</button>
      </div>
      <div>
        <button onClick={handleProfile}>Profile</button>
      </div>
      <div>
        <button onClick={handleLogout}>Log out</button>
      </div>
    </nav>
  );
}
