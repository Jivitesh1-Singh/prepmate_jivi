import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import MessageToast from '../components/MessageToast';
import ActionButton from '../components/ActionButton';
import { user as userService, interview as interviewService } from '../services/api';
import '../styles/dashboard.css';
import '../styles/history.css';

export default function History() {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('info');

  const checkAuth = useCallback(() => {
    const token = localStorage.getItem("prep_token");
    if (!token) {
      navigate("/signup");
      return false;
    }
    return true;
  }, [navigate]);


  const loadHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await userService.getHistory();
      setInterviews(response.data.interviews || []);
    } catch (error) {
      console.error("Failed to load history:", error);
      if (error.response?.status === 401) {
        localStorage.removeItem("prep_token");
        navigate("/signup");
        return;
      }
      setError(error.response?.data?.error || error.message || 'Failed to load history');
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  const showDetail = async (id) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await interviewService.getInterview(id);
      const interview = response.data.interview || response.data;
      setSelectedInterview(interview);
    } catch (error) {
      console.error("Failed to load interview details:", error);
      if (error.response?.status === 401) {
        localStorage.removeItem("prep_token");
        navigate("/signup");
        return;
      }
      setError(error.response?.data?.error || error.message || 'Failed to load interview details');
    } finally {
      setIsLoading(false);
    }
  };

  const showMessage = (messageText, type = 'info') => {
    setMessage(messageText);
    setMessageType(type);
    
    // Auto-hide message after 3 seconds
    setTimeout(() => {
      setMessage(null);
    }, 3000);
  };

  const deleteInterview = async (interviewId, interviewTopic) => {
    // Show confirmation dialog
    const confirmed = confirm(`Are you sure you want to delete "${interviewTopic}"? This action cannot be undone.`);
    
    if (!confirmed) {
      return;
    }

    try {
      await interviewService.deleteInterview(interviewId);

      // Show success message
      showMessage("Interview deleted successfully!", 'success');
      
      // Reload the history to reflect the changes
      loadHistory();
      
      // Clear the detail view if the deleted interview was being shown
      setSelectedInterview(null);
      
    } catch (error) {
      console.error("Failed to delete interview:", error);
      if (error.response?.status === 401) {
        localStorage.removeItem("prep_token");
        navigate("/signup");
        return;
      }
      showMessage("Error deleting interview: " + (error.response?.data?.error || error.message), 'error');
    }
  };

  useEffect(() => {
    // Check authentication
    if (!checkAuth()) {
      return;
    }

    // Load history
    loadHistory();

    // Apply dark theme on load
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
  }, [checkAuth, loadHistory]);

  return (
    <>
      <MessageToast message={message} messageType={messageType} />

      <PageLayout 
        title="Interview History"
        subtitle="Review your past interview sessions. Track your progress and learn from previous attempts"
        disableHero={true}
        className="history-page"
      >
        {/* Prompt 1 — Hero Section */}
        <div className="history-hero">
          <h1>Manage Interview History</h1>
          <p>
            Review your past interview sessions, track your performance, 
            and identify areas to improve based on AI feedback.
          </p>
        </div>

        <div id="list">
          {isLoading ? (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              padding: '40px',
              fontSize: '1.1rem'
            }}>
              Loading interview history...
            </div>
          ) : error ? (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              padding: '40px',
              fontSize: '1.1rem',
              color: '#dc3545'
            }}>
              {error}
            </div>
          ) : interviews.length > 0 ? (
            interviews.map((iv) => {
              const status = iv.status || 'unknown';
              const source = iv.source ? ` (${iv.source})` : '';
              
              // Determine score class for card styling and badge
              let scoreClass = '';
              let badgeClass = '';
              let scoreValue = null;
              if (status === 'graded' && iv.totalScore !== undefined) {
                scoreValue = Math.round(iv.totalScore * 100);
                if (iv.totalScore >= 0.7) {
                  scoreClass = 'score-green';
                  badgeClass = 'green';
                } else if (iv.totalScore >= 0.5) {
                  scoreClass = 'score-yellow';
                  badgeClass = 'yellow';
                } else {
                  scoreClass = 'score-red';
                  badgeClass = 'red';
                }
              }
              
              return (
                <div key={iv._id} className={`history-card ${scoreClass}`}>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button
                      onClick={() => showDetail(iv._id)}
                      style={{
                        flex: 1,
                        padding: 0,
                        backgroundColor: 'transparent',
                        color: 'var(--text)',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontWeight: 500,
                        fontSize: '1rem'
                      }}
                    >
                      {`${iv.topic || 'Interview'}${source}, ${new Date(iv.startedAt).toLocaleString()}`}
                    </button>
                    
                    {scoreValue !== null && (
                      <span className={`score-badge ${badgeClass}`}>
                        {scoreValue}%
                      </span>
                    )}
                  </div>
                  
                  <ActionButton 
                    variant="danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteInterview(iv._id, iv.topic || 'Interview');
                    }}
                    className="delete-btn"
                    style={{
                      padding: '8px 12px',
                      fontSize: '14px',
                      minWidth: '40px'
                    }}
                    title="Delete interview"
                  >
                    <i className="fa fa-trash"></i>
                  </ActionButton>
                </div>
              );
            })
          ) : (
            <p>No interview history found.</p>
          )}
        </div>
        <div id="detail">
          {isLoading && selectedInterview === null ? (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              padding: '40px',
              fontSize: '1.1rem'
            }}>
              Loading interview details...
            </div>
          ) : selectedInterview && (
            <div className="interview-detail-card">
              <h2>Interview Details</h2>
              <div className="detail-section">
                <span><strong>Topic:</strong> {selectedInterview.topic || 'N/A'}</span>
                <span><strong>Source:</strong> {selectedInterview.source || 'N/A'}</span>
                <span><strong>Difficulty:</strong> {selectedInterview.difficulty || 'N/A'}</span>
                <span><strong>Status:</strong> <span style={{
                  padding: '4px 8px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  background: selectedInterview.status === 'graded' ? '#28a745' : selectedInterview.status === 'submitted' ? '#17a2b8' : '#ffc107',
                  color: 'white'
                }}>{selectedInterview.status?.toUpperCase() || 'UNKNOWN'}</span></span>
                {selectedInterview.totalScore && (
                  <span><strong>Total Score:</strong> <span className={selectedInterview.totalScore >= 0.7 ? 'score-green' : selectedInterview.totalScore >= 0.5 ? 'score-yellow' : 'score-red'} style={{
                    fontSize: '1.2em',
                    fontWeight: 'bold'
                  }}>{Math.round(selectedInterview.totalScore * 100)}%</span></span>
                )}
                <span><strong>Started:</strong> {new Date(selectedInterview.startedAt).toLocaleString()}</span>
                {selectedInterview.endedAt && (
                  <span><strong>Ended:</strong> {new Date(selectedInterview.endedAt).toLocaleString()}</span>
                )}
              </div>
              
              <div className="divider-gradient" />
              
              {selectedInterview.questions && selectedInterview.questions.length > 0 && (
                <>
                  <h4>Questions & Answers</h4>
                  {selectedInterview.questions.map((question, index) => {
                    const questionType = question.role || question.type || 'dsa';
                    const score = question.score !== undefined ? Math.round(question.score * 100) : 'N/A';
                    const scoreColor = question.score >= 0.7 ? '#28a745' : question.score >= 0.5 ? '#ffc107' : '#dc3545';
                    
                    return (
                      <div key={question.qid} className="qa-block">
                        <h3>
                          Q{index + 1}: {questionType.toUpperCase()} 
                          {question.score !== undefined && (
                            <span style={{color: scoreColor, fontWeight: 'bold'}}> ({score}%)</span>
                          )}
                        </h3>
                        <p>{question.prompt}</p>
                        
                        {question.userApproach && (
                          <div style={{marginBottom: '10px'}}>
                            <strong>Your Approach:</strong>
                            <div style={{
                              background: 'rgba(0,0,0,0.05)',
                              padding: '10px',
                              borderRadius: '8px',
                              marginTop: '6px',
                              whiteSpace: 'pre-wrap',
                              border: '1px solid rgba(255,255,255,0.2)'
                            }}>{question.userApproach}</div>
                          </div>
                        )}
                        
                        {question.userCode && (
                          <div style={{marginBottom: '10px'}}>
                            <strong>Your Code:</strong>
                            <div style={{
                              background: 'rgba(0,0,0,0.05)',
                              padding: '10px',
                              borderRadius: '8px',
                              marginTop: '6px',
                              fontFamily: 'monospace',
                              whiteSpace: 'pre-wrap',
                              border: '1px solid rgba(255,255,255,0.2)'
                            }}>{question.userCode}</div>
                            {question.codeLanguage && (
                              <small style={{opacity: 0.8}}>Language: {question.codeLanguage}</small>
                            )}
                          </div>
                        )}
                        
                        {question.aiFeedback && (
                          <div>
                            <strong>AI Feedback:</strong>
                            <div className="ai-feedback">{question.aiFeedback}</div>
                          </div>
                        )}
                        
                        {question.timeTakenSec && (
                          <p style={{margin: '0', opacity: 0.8, fontSize: '0.9em'}}>
                            <strong>Time taken:</strong> {question.timeTakenSec} seconds
                          </p>
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>
      </PageLayout>
    </>
  );
}
