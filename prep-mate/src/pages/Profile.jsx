import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageLayout from '../components/PageLayout';
import MessageToast from '../components/MessageToast';
import ActionButton from '../components/ActionButton';
import { user as userService } from '../services/api';
import '../styles/dashboard.css';
import '../styles/profile.css';

export default function Profile() {
  const navigate = useNavigate();
  const { user: authUser, isAuthenticated } = useAuth();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('info');
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    skills: ''
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState('Choose File');

  const showMessage = (messageText, type = 'info') => {
    setMessage(messageText);
    setMessageType(type);
    
    // Auto-hide message after 3 seconds
    setTimeout(() => {
      setMessage(null);
    }, 3000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };


  const fetchProfile = useCallback(async () => {
    try {
      const response = await userService.getProfile();
      if (response.data.user) {
        const userData = response.data.user;
        setUser(userData);
        
        // Update form data
        setFormData({
          name: userData.name || '',
          bio: userData.bio || '',
          skills: (userData.skills && userData.skills.length > 0) ? userData.skills.join(", ") : ''
        });
      }
    } catch (error) {
      console.error("Failed to fetch profile:", error);
      if (error.response?.status === 401) {
        localStorage.removeItem("prep_token");
        navigate("/signup");
      }
    }
  }, [navigate]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const body = {
        name: formData.name.trim(),
        bio: formData.bio.trim(),
        skills: formData.skills.trim(),
      };

      await userService.updateProfile(body);

      showMessage("Profile updated successfully!", 'success');
      fetchProfile();
    } catch (error) {
      showMessage("Update failed: " + (error.response?.data?.error || error.message), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!selectedFile) {
        showMessage("Please choose a file", 'error');
        return;
      }

      const fd = new FormData();
      fd.append("resume", selectedFile);

      const response = await userService.uploadResume(fd);
      let message = "Resume uploaded & parsed successfully!";
      
      if (response.data.parsedTextPreview) {
        message += `\n\nText preview: ${response.data.parsedTextPreview}`;
      }
      
      if (response.data.extractedSkills && response.data.extractedSkills.length > 0) {
        message += `\n\nExtracted skills: ${response.data.extractedSkills.join(', ')}`;
      }
      
      showMessage(message, 'success');
      fetchProfile();
    } catch (error) {
      showMessage("Upload failed: " + (error.response?.data?.error || error.message), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
    setFileName(file ? file.name : 'Choose File');
  };

  useEffect(() => {
    // Check authentication using AuthContext
    if (!isAuthenticated) {
      navigate('/signup');
      return;
    }

    // Load profile
    fetchProfile();

    // Apply dark theme on load
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
  }, [isAuthenticated, navigate, fetchProfile]);

  return (
    <>
      <MessageToast message={message} messageType={messageType} />

      <PageLayout title="My Profile" disableHero={true}>
        <section id="mainCard" className="profile-page">
          <div id="intro">My Profile</div>
          
          {/* Replaced #profileBox with structured profile details */}
          <div id="profileDetails" className="profile-display-card">
            <h4>User Information</h4>
            <p><strong>Name:</strong> <span id="displayName">{user?.name || authUser?.name || 'N/A'}</span></p>
            <p><strong>Email:</strong> <span id="displayEmail">{user?.email || authUser?.email || 'N/A'}</span></p>
            <p><strong>Skills:</strong> <span id="displaySkills">{user?.skills && user.skills.length > 0 ? user.skills.join(', ') : 'N/A'}</span></p>
            <p><strong>Bio:</strong> <span id="displayBio">{user?.bio || 'N/A'}</span></p>
            <p id="displayResumeLink">
              <strong>Resume:</strong> {user?.resumeUrl ? (
                <a href={user.resumeUrl} target="_blank" rel="noopener noreferrer" className="resume-link">
                  View Resume
                </a>
              ) : 'N/A'}
            </p>
          </div>

          <h3>Update Profile</h3>
          <form id="updateForm" onSubmit={handleUpdateProfile}>
            <input 
              name="name"
              placeholder="Name" 
              value={formData.name}
              onChange={handleInputChange}
            /><br />
            <input 
              name="skills"
              placeholder="Skills (comma separated)" 
              value={formData.skills}
              onChange={handleInputChange}
            /><br />
            <textarea 
              name="bio"
              placeholder="Bio" 
              value={formData.bio}
              onChange={handleInputChange}
            ></textarea><br />
            <button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <h3>Upload Resume (File)</h3>
          <form id="fileForm" encType="multipart/form-data" onSubmit={handleResumeUpload}>
            <label htmlFor="resumeFile" className="custom-file-upload">
              <span>{fileName}</span>
            </label>
            <input
              type="file"
              id="resumeFile"
              name="resume"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleFileChange}
            /><br />
            <ActionButton 
              type="submit" 
              className="profile-primary-btn" 
              disabled={isLoading}
              isLoading={isLoading}
            >
              {isLoading ? 'Uploading...' : 'Upload File'}
            </ActionButton>
          </form>
        </section>
      </PageLayout>
    </>
  );
}