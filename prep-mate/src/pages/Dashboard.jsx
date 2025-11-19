import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageLayout from '../components/PageLayout';
import LoadingOverlay from '../components/LoadingOverlay';
import TopicCard from '../components/TopicCard';
import ActionButton from '../components/ActionButton';
import { interview as interviewService, user as userService } from '../services/api';
import '../styles/dashboard.css';

// Topic data structure
const TOPICS = [
  'Greedy',
  'Backtracking and Recursion',
  'DFS/BFS',
  'Stacks and Queues',
  'Binary Search',
  'Dynamic Programming',
  '2-Pointer and Sliding Window',
  'Linked Lists',
  'Tries',
  'Heap',
  'Strings'
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Loading...');

  // Check authentication on mount
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/signup');
      return;
    }
    
    // Apply dark theme
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
  }, [isAuthenticated, navigate]);

  // Load dashboard data on mount
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setShowLoadingOverlay(true);
        setLoadingMessage('Loading dashboard data...');
        await userService.getDashboardData();
        // Dashboard data loaded successfully
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        // Dashboard can still function without additional data
      } finally {
        setShowLoadingOverlay(false);
      }
    };

    if (isAuthenticated) {
      loadDashboardData();
    }
  }, [isAuthenticated]);

  // User info is now available from AuthContext
  const userName = user?.name || 'User';


  const handleTopicClick = (topic) => {
    setSelectedTopics(prev => {
      if (prev.includes(topic)) {
        return prev.filter(t => t !== topic);
      } else {
        return [...prev, topic];
      }
    });
  };

  // Check if continue button should be enabled
  const isContinueEnabled = selectedTopics.length > 0;

  const showInterviewLoading = (message) => {
    setLoadingMessage(message || 'Please wait...');
    setShowLoadingOverlay(true);
  };

  const hideInterviewLoading = () => {
    setShowLoadingOverlay(false);
  };

  const startInterview = async (source) => {
    try {
      // Show loading
      showInterviewLoading('Starting resume-based interview...');
      
      const requestBody = { source: 'resume' };
      
      const response = await interviewService.startAI(requestBody);
      
      // Store interview ID and redirect
      localStorage.setItem('currentInterviewId', response.data.interview._id);
      navigate(`/interview?id=${response.data.interview._id}`);
      
    } catch (error) {
      console.error('Error starting interview:', error);
      hideInterviewLoading();
      
      if (error.response?.data?.error?.includes('No resume found')) {
        alert('Please upload a resume first to start a resume-based interview.');
      } else {
        alert('Failed to start interview: ' + (error.response?.data?.error || error.message));
      }
    }
  };

  const handleResumeInterview = () => {
    startInterview('resume');
  };

  const handleContinueSelect = async () => {
    if (selectedTopics.length === 0) {
      alert("Please select at least one topic to continue");
      return;
    }

    try {
      showInterviewLoading('Starting topic-based interview...');

      // Backend expects a single topic string. Join selections into a label.
      const topicLabel = selectedTopics.join(', ');

      const response = await interviewService.startAI({ 
        source: 'topic', 
        topic: topicLabel, 
        difficulty: 'medium' 
      });

      // Save interview id and navigate to interview page
      localStorage.setItem('currentInterviewId', response.data.interview._id);
      navigate(`/interview?id=${response.data.interview._id}`);
    } catch (error) {
      console.error('Error starting topic interview:', error);
      alert(error.response?.data?.error || error.message || 'Something went wrong');
    } finally {
      hideInterviewLoading();
    }
  };

  const handleStartQuiz = () => {
    // For now, this is a placeholder function
    // The quiz modal functionality can be implemented later
    alert('Quiz functionality coming soon! For now, please use the topic selection above.');
  };

  return (
    <>
      <PageLayout 
        title={`Welcome, ${userName}`}
        subtitle="Quick practice. Real confidence. What would you like to test today?"
      >
        

        {/* Interview Options Section */}
        <div id="interviewOptions" style={{marginBottom: '30px'}}>
          <div style={{display: 'flex', gap: '20px', justifyContent: 'center', marginBottom: '20px'}}>
            <ActionButton 
              variant="secondary"
              onClick={handleResumeInterview}
              className="interviewBtn"
            >
              Start Resume-Based Interview
            </ActionButton>
          </div>
          <div id="interviewInfo" style={{background: 'rgba(255,255,255,0.1)', padding: '15px', borderRadius: '10px', margin: '0 20px', display: 'none'}}>
            <p style={{color: 'white', margin: '0', fontSize: '0.9rem',}} id="interviewInfoText"></p>
          </div>
        </div>

        {/* DSA section — left aligned */}
        <section id="dsaSection" style={{ width: '100%', maxWidth: 1200, margin: '48px auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', gap: 24 }}>
            <div style={{ flex: 1, minWidth: 360 }}>
              <h2 id="dsaHeading" style={{ textAlign: 'left', fontSize: '1.5rem', letterSpacing: '1.4px', margin: 0 }}>
                DSA-based Interviews
              </h2>
              <p id="dsaSubtext" style={{
                marginTop: 12,
                textAlign: 'left',
                color: 'var(--muted-text, #bdb3b3)',
                lineHeight: 1.6,
                width: '100%',       /* stretch across section width */
                maxWidth: 'none'     /* prevent old max-width restriction */
              }}>
                Select the topics below that you want to practise. After choosing topics, click "Start Interview" to begin a timed stream of problems — you can control difficulty and time per question.
              </p>
            </div>
          </div>

          {/* topics wrapper (we will move existing topic cards into this) */}
          <div id="dsaTopics" style={{ marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'flex-start' }}>
            {/* Move existing .topicCard elements into here (next prompt) */}
          </div>
        </section>

        <div id="topics1" style={{color: 'white'}}>
          {TOPICS.slice(0, 5).map((topic) => (
            <TopicCard 
              key={topic}
              topic={topic}
              isSelected={selectedTopics.includes(topic)}
              onClick={handleTopicClick}
            />
          ))}
        </div>
        <div id="topics2" style={{color: 'white'}}>
          {TOPICS.slice(5).map((topic) => (
            <TopicCard 
              key={topic}
              topic={topic}
              isSelected={selectedTopics.includes(topic)}
              onClick={handleTopicClick}
            />
          ))}
        </div>
        <button 
          id="continueSelect" 
          onClick={handleContinueSelect}
          disabled={!isContinueEnabled}
          style={{
            opacity: isContinueEnabled ? 1 : 0.5,
            cursor: isContinueEnabled ? 'pointer' : 'not-allowed'
          }}
        >
          Continue with your selections
          <svg
            width="1.75rem"
            height="1.75rem"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M20 14L18.9683 16.7881C17.6155 20.444 16.9391 22.272 15.6056 23.6056C14.2721 24.939 12.4441 25.6154 8.7881 26.9684L6 28L8.7881 29.0316C12.4441 30.3846 14.2721 31.061 15.6056 32.3944C16.9391 33.728 17.6155 35.556 18.9683 39.2118L20 42L21.0316 39.2118C22.3846 35.556 23.061 33.728 24.3944 32.3944C25.728 31.061 27.556 30.3846 31.2118 29.0316L34 28L31.2118 26.9684C27.556 25.6154 25.728 24.939 24.3944 23.6056C23.061 22.272 22.3846 20.444 21.0316 16.7881L20 14Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M36 6L35.5578 7.1949C34.978 8.76174 34.6882 9.54518 34.1166 10.1167C33.5452 10.6882 32.7618 10.9781 31.195 11.5578L30 12L31.195 12.4422C32.7618 13.0219 33.5452 13.3118 34.1166 13.8833C34.6882 14.4548 34.978 15.2383 35.5578 16.8051L36 18L36.4422 16.8051C37.022 15.2383 37.3118 14.4548 37.8834 13.8833C38.4548 13.3118 39.2382 13.0219 40.805 12.4422L42 12L40.805 11.5578C39.2382 10.9781 38.4548 10.6882 37.8834 10.1167C37.3118 9.54518 37.022 8.76174 36.4422 7.1949L36 6Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </PageLayout>

      {/* Topic Selection Modal for Quiz */}
      <div id="topicModal" style={{display: 'none', position: 'fixed', top: '0', left: '0', width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', zIndex: '1000'}}>
        <div style={{position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', padding: '30px', borderRadius: '15px', maxWidth: '600px', width: '90%'}}>
          <h2 style={{marginBottom: '20px', color: '#333'}}>🎯 Select Topics for Quiz</h2>
          <p style={{marginBottom: '20px', color: '#666'}}>Choose the topics you'd like to be tested on:</p>
          
          <div id="topicGrid" style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px', marginBottom: '25px'}}>
            <div className="topicOption" data-topic="arrays">Arrays & Strings</div>
            <div className="topicOption" data-topic="graphs">Graphs & Trees</div>
            <div className="topicOption" data-topic="dp">Dynamic Programming</div>
            <div className="topicOption" data-topic="sql">SQL & Databases</div>
            <div className="topicOption" data-topic="system-design">System Design</div>
            <div className="topicOption" data-topic="os">Operating Systems</div>
            <div className="topicOption" data-topic="networks">Computer Networks</div>
            <div className="topicOption" data-topic="algorithms">Algorithms</div>
            <div className="topicOption" data-topic="data-structures">Data Structures</div>
            <div className="topicOption" data-topic="javascript">JavaScript</div>
            <div className="topicOption" data-topic="python">Python</div>
            <div className="topicOption" data-topic="java">Java</div>
          </div>
          
          <div style={{textAlign: 'center'}}>
            <ActionButton 
              variant="primary"
              onClick={handleStartQuiz}
              style={{marginRight: '10px'}}
            >
              Start Quiz
            </ActionButton>
            <ActionButton 
              variant="cancel"
              onClick={() => {}}
            >
              Cancel
            </ActionButton>
          </div>
        </div>
      </div>

      <LoadingOverlay isVisible={showLoadingOverlay} message={loadingMessage} />

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          
          .topicCard {
            transition: all 0.3s ease;
            cursor: pointer;
            user-select: none;
          }
          
          .topicCard:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(0,0,0,0.2);
          }
          
          .topicCard.selected {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
            color: white;
            transform: scale(1.05);
            box-shadow: 0 6px 12px rgba(79, 172, 254, 0.4);
          }
          
          .topicOption {
            background: #f8f9fa;
            border: 2px solid #e9ecef;
            border-radius: 8px;
            padding: 12px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            user-select: none;
            font-size: 0.9rem;
          }
          
          .topicOption:hover {
            border-color: #4facfe;
            background: #e3f2fd;
          }
          
          .topicOption.selected {
            background: #4facfe;
            color: white;
            border-color: #4facfe;
          }
          
          .quizBtn:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
          }
          
          .interviewBtn:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
          }
        `}
      </style>
    </>
  );
}
