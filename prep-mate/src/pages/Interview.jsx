import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import LoadingOverlay from '../components/LoadingOverlay';
import MessageToast from '../components/MessageToast';
import StatusBadge from '../components/StatusBadge';
import ActionButton from '../components/ActionButton';
import { MicToggle } from '../components/MicToggle';
import useSpeech from '../hooks/useSpeech';
import { interview as interviewService } from '../services/api';
import { 
  loadQuestionState, 
  saveQuestionState, 
  createQuestionState,
  loadAllQuestionStates,
  addToSyncQueue 
} from '../utils/interviewStorage';
import '../styles/dashboard.css';
import '../styles/interview.css';

export default function Interview() {
  const navigate = useNavigate();
  const [interview, setInterview] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Per-question state
  const [questionStates, setQuestionStates] = useState({});
  const [currentStep, setCurrentStep] = useState('approach'); // 'approach' | 'code'
  
  // Current question data
  const [userApproach, setUserApproach] = useState('');
  const [transcript, setTranscript] = useState('');
  const [userCode, setUserCode] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('javascript');
  const [timeComplexity, setTimeComplexity] = useState('');
  const [spaceComplexity, setSpaceComplexity] = useState('');
  
  // Speech recognition state - with sticky localStorage persistence
  const getStoredMicState = useCallback((qid) => {
    if (!qid) return false;
    try {
      const key = `prepMate:micListening:${interviewIdRef.current}:${qid}`;
      return localStorage.getItem(key) === 'true';
    } catch {
      return false;
    }
  }, []);

  const storeMicState = useCallback((qid, isListening) => {
    if (!qid) return;
    try {
      const key = `prepMate:micListening:${interviewIdRef.current}:${qid}`;
      if (isListening) {
        localStorage.setItem(key, 'true');
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const [micListening, setMicListening] = useState(false);
  
  const { 
    listening, 
    interimText, 
    finalText, 
    error: speechError, 
    isSupported: speechSupported,
    start: startSpeech, 
    stop: stopSpeech, 
    reset: resetSpeech,
    setFinalText 
  } = useSpeech({ lang: 'en-US', shouldListen: micListening });
  
  // UI state
  const [timer, setTimer] = useState('00:00');
  const [questionTimer, setQuestionTimer] = useState('00:00');
  const [aceEditor, setAceEditor] = useState(null);
  const [isAceInitialized, setIsAceInitialized] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('info');
  const [isSaving, setIsSaving] = useState(false);
  const [submittingInterview, setSubmittingInterview] = useState(false);
  
  // Refs
  const autosaveTimerRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const questionTimerIntervalRef = useRef(null);
  const interviewStartTimeRef = useRef(null);
  const questionStartTimeRef = useRef(null);
  const interviewIdRef = useRef(null);
  const languageChangeTimerRef = useRef(null);
  const editorInitInProgressRef = useRef(false);
  const aceCurrentQidRef = useRef(null);

  // Get current question
  const currentQuestion = interview?.questions?.[currentQuestionIndex] || null;
  const currentQid = currentQuestion?.qid || null;
  const currentState = currentQid ? questionStates[currentQid] : null;
  
  // Determine question type: Q3 & Q4 (indices 2 & 3) are code questions
  const getQuestionType = (index) => {
    // Q3 and Q4 (indices 2 & 3) are code questions
    const isResumeBased = interview?.source === 'resume';
    if (!isResumeBased && index >= 2 && index <= 3) return 'code';
    // Q1 and Q2 (indices 0 & 1) are approach only
    return 'approach';
  };
  
  const questionType = currentQuestionIndex !== null ? getQuestionType(currentQuestionIndex) : 'approach';
  const hasCodeEditor = questionType === 'code';

  // Load interview data
  const loadInterviewData = useCallback(async (interviewId) => {
    try {
      const token = localStorage.getItem('prep_token');
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await interviewService.getInterview(interviewId);
      const data = response.data;
      const interviewData = data.interview;
      
      // Guard against stale/invalid interview
      if (!interviewData || !Array.isArray(interviewData.questions) || 
          interviewData.questions.length === 0 || 
          (interviewData.status && interviewData.status !== 'in_progress')) {
        try { 
          localStorage.removeItem('currentInterviewId'); 
        } catch(e) {
          console.error('Error removing interview ID:', e);
        }
        navigate('/');
        return;
      }
      
      setInterview(interviewData);
      interviewStartTimeRef.current = new Date(interviewData.startedAt);
      interviewIdRef.current = interviewId;

      // Load persisted question states from localStorage
      const savedStates = loadAllQuestionStates(interviewId);
      const states = {};
      
      interviewData.questions.forEach(q => {
        const saved = savedStates[q.qid];
        if (saved) {
          states[q.qid] = saved;
        } else {
          // Initialize from server data if available
          states[q.qid] = createQuestionState();
          if (q.userApproach) {
            states[q.qid].approachText = q.userApproach;
            states[q.qid].approachSubmitted = !!q.approachSubmittedAt;
            states[q.qid].approachSubmittedAt = q.approachSubmittedAt;
          }
          if (q.userCode) {
            states[q.qid].code = q.userCode;
            states[q.qid].codeSubmitted = !!q.answeredAt;
            states[q.qid].codeSubmittedAt = q.answeredAt;
          }
          if (q.codeLanguage) {
            states[q.qid].codeLanguage = q.codeLanguage;
          }
        }
      });
      
      setQuestionStates(states);

      // Find first incomplete question
      let firstIncompleteIndex = 0;
      for (let i = 0; i < interviewData.questions.length; i++) {
        const q = interviewData.questions[i];
        const state = states[q.qid];
        if (!state?.approachSubmitted || !state?.codeSubmitted) {
          firstIncompleteIndex = i;
          break;
        }
      }
      setCurrentQuestionIndex(firstIncompleteIndex);
      
    } catch (error) {
      console.error('Error loading interview:', error);
      setError('Failed to load interview');
    }
  }, [navigate]);

  // Initialize interview
  useEffect(() => {
    const loadInterview = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const idFromUrl = urlParams.get('id');
        const interviewId = idFromUrl || localStorage.getItem('currentInterviewId');
        
        if (idFromUrl) {
          try { 
            localStorage.setItem('currentInterviewId', idFromUrl); 
          } catch(e) {
            console.error('Error setting interview ID:', e);
          }
        }
        
        if (!interviewId) {
          setError('No interview ID provided');
          return;
        }

        await loadInterviewData(interviewId);
        
        document.body.classList.add('dark');
        document.documentElement.classList.add('dark');
        
      } catch (error) {
        console.error('Error initializing interview:', error);
        setError('Failed to initialize interview');
      } finally {
        setIsLoading(false);
      }
    };

    loadInterview();
  }, [loadInterviewData]);

  // Update current question data when question changes
  useEffect(() => {
    if (!currentQuestion || !currentState) return;

    setUserApproach(currentState.approachText || '');
    setTranscript(currentState.transcript || '');
    setUserCode(currentState.code || '');
    setCodeLanguage(currentState.codeLanguage || 'javascript');
    setTimeComplexity(currentState.timeComplexity || '');
    setSpaceComplexity(currentState.spaceComplexity || '');
    
    // Restore mic state from localStorage when switching questions
    const storedMicState = getStoredMicState(currentQuestion.qid);
    if (storedMicState && !micListening) {
      setMicListening(true);
      // Start speech after a brief delay to ensure recognition is ready
      setTimeout(() => {
        resetSpeech();
        startSpeech();
      }, 100);
    } else if (!storedMicState && micListening) {
      // Stop if not stored for this question
      setMicListening(false);
      stopSpeech();
    }

    // Determine current step based on question type
    const qType = getQuestionType(currentQuestionIndex);
    if (qType === 'approach') {
      // Approach-only questions always show approach
      setCurrentStep('approach');
    } else {
      // Code questions: show approach first, then code if approach submitted
      if (!currentState.approachSubmitted) {
        setCurrentStep('approach');
      } else if (!currentState.codeSubmitted) {
        // Respect user's manual choice: if they clicked Back to Approach, do not override
        setCurrentStep(prev => (prev === 'approach' ? 'approach' : 'code'));
      } else {
        setCurrentStep('code'); // Show code even if submitted
      }
    }

    // Reset question timer
    questionStartTimeRef.current = new Date();
    
  }, [currentQuestion, currentState, currentQuestionIndex, micListening, getStoredMicState, resetSpeech, startSpeech, stopSpeech]);

  // Timer effects
  useEffect(() => {
    if (!interviewStartTimeRef.current) return;
    
    const updateTimer = () => {
      const now = new Date();
      const elapsed = Math.floor((now - interviewStartTimeRef.current) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      setTimer(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    };
    
    updateTimer();
    timerIntervalRef.current = setInterval(updateTimer, 1000);
    
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [interviewStartTimeRef.current]);

  useEffect(() => {
    if (!questionStartTimeRef.current) return;
    
    const updateQuestionTimer = () => {
      const now = new Date();
      const elapsed = Math.floor((now - questionStartTimeRef.current) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      setQuestionTimer(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    };
    
    updateQuestionTimer();
    questionTimerIntervalRef.current = setInterval(updateQuestionTimer, 1000);
    
    return () => {
      if (questionTimerIntervalRef.current) {
        clearInterval(questionTimerIntervalRef.current);
      }
    };
  }, [questionStartTimeRef.current]);

  // Save question state to localStorage
  // Debounced state persistence to prevent flicker
  const persistDebounceTimerRef = useRef({});
  
  const persistQuestionState = useCallback((qid, updates) => {
    if (!interviewIdRef.current || !qid) return;
    
    // Optimistic state update - immediate
    setQuestionStates(prev => {
      const currentState = prev[qid] || createQuestionState();
      const newState = { ...currentState, ...updates };
      
      // Debounce localStorage writes to prevent excessive I/O
      const timerKey = `${interviewIdRef.current}:${qid}`;
      if (persistDebounceTimerRef.current[timerKey]) {
        clearTimeout(persistDebounceTimerRef.current[timerKey]);
      }
      
      persistDebounceTimerRef.current[timerKey] = setTimeout(() => {
        // Use latest state from closure
        saveQuestionState(interviewIdRef.current, qid, newState);
        delete persistDebounceTimerRef.current[timerKey];
      }, 500); // Debounce localStorage writes by 500ms
      
      return { ...prev, [qid]: newState };
    });
  }, []);

  // Helper function: Map language to Ace mode - MUST be defined before use
  const mapToAceMode = useCallback((lang) => {
    const langLower = (lang || '').toLowerCase().trim();
    switch(langLower){
      case 'python': return 'ace/mode/python';
      case 'java': return 'ace/mode/java';
      case 'cpp': 
      case 'c++': return 'ace/mode/c_cpp';
      case 'csharp': 
      case 'c#': return 'ace/mode/csharp';
      case 'go': 
      case 'golang': return 'ace/mode/golang';
      case 'javascript':
      case 'js': 
      default: return 'ace/mode/javascript';
    }
  }, []);

  // Auto-detect programming language from code - MUST be defined before use in other callbacks
  const detectLanguageFromCode = useCallback((code) => {
    if (!code || !code.trim()) return null;
    
    const codeLower = code.toLowerCase();
    
    // Python patterns
    if (codeLower.includes('def ') || codeLower.includes('import ') || 
        codeLower.includes('print(') || codeLower.includes('if __name__') ||
        codeLower.includes('lambda ') || codeLower.includes('async def')) {
      return 'python';
    }
    
    // Java patterns
    if (codeLower.includes('public class') || codeLower.includes('public static void main') ||
        codeLower.includes('@override') || codeLower.includes('system.out.println') ||
        codeLower.includes('import java.')) {
      return 'java';
      }
    
    // C++ patterns
    if (codeLower.includes('#include') || codeLower.includes('using namespace std') ||
        codeLower.includes('std::') || codeLower.includes('int main()') ||
        codeLower.includes('cout <<') || codeLower.includes('endl')) {
      return 'cpp';
    }
    
    // C# patterns
    if (codeLower.includes('using system') || codeLower.includes('namespace ') ||
        codeLower.includes('console.writeline') || codeLower.includes('public class') ||
        (codeLower.includes('class ') && codeLower.includes('{'))) {
      return 'csharp';
    }
    
    // Go patterns
    if (codeLower.includes('package ') || codeLower.includes('func main()') ||
        codeLower.includes('import (') || codeLower.includes('fmt.println') ||
        codeLower.includes(':= ')) {
      return 'go';
    }
    
    // JavaScript patterns (default)
    if (codeLower.includes('function ') || codeLower.includes('const ') ||
        codeLower.includes('let ') || codeLower.includes('var ') ||
        codeLower.includes('console.log') || codeLower.includes('=>') ||
        codeLower.includes('require(') || codeLower.includes('import ')) {
      return 'javascript';
    }
    
    // Default to current language or javascript
    return codeLanguage || 'javascript';
  }, [codeLanguage]);

  // Handle mic toggle - sticky with localStorage persistence
  const handleMicToggle = useCallback((next) => {
    if (!currentQuestion) return;
    
    setMicListening(next);
    storeMicState(currentQuestion.qid, next);
    
    if (next) {
      resetSpeech();
      startSpeech();
    } else {
      stopSpeech();
    }
  }, [currentQuestion, startSpeech, stopSpeech, resetSpeech, storeMicState]);

  // Handle speech transcript changes
  useEffect(() => {
    if (finalText) {
      const trimmed = finalText.trim();
      if (trimmed) {
        setTranscript(prev => prev + (prev ? ' ' : '') + trimmed);
        setUserApproach(prev => {
          const newText = prev + (prev ? ' ' : '') + trimmed;
          persistQuestionState(currentQuestion?.qid, { approachText: newText });
          return newText;
        });
        setFinalText(''); // Clear after appending
      }
    }
  }, [finalText, currentQuestion, persistQuestionState, setFinalText]);

  // Submit approach
  const submitApproach = useCallback(async () => {
    if (!currentQuestion || !interviewIdRef.current || !userApproach.trim()) {
      showMessage('Please provide an approach before submitting', 'error');
      return;
    }

    setIsSaving(true);
    try {
      // Save to server
      await interviewService.saveApproach(interviewIdRef.current, currentQuestion.qid, {
        approachText: userApproach,
        transcript: transcript
      });

      // Update local state
      persistQuestionState(currentQuestion.qid, {
        approachText: userApproach,
        transcript: transcript,
        approachSubmitted: true,
        approachSubmittedAt: new Date().toISOString()
      });

      // Unlock code editor if it's a code question
      if (hasCodeEditor) {
        setCurrentStep('code');
        showMessage('Approach saved. Editor unlocked.', 'success');
        
        // Unlock and focus editor after a short delay
        setTimeout(() => {
          if (aceEditor && isAceInitialized) {
            aceEditor.setReadOnly(false);
            aceEditor.focus();
            // Move cursor to end
            aceEditor.moveCursorTo(aceEditor.session.getLength(), 0);
          }
        }, 400);
      } else {
        // Approach-only question: move to next
        showMessage('Approach saved successfully!', 'success');
        if (currentQuestionIndex < interview.questions.length - 1) {
          setTimeout(() => {
            setCurrentQuestionIndex(prev => prev + 1);
          }, 1000);
        }
      }

    } catch (error) {
      console.error('Error saving approach:', error);
      
      // Queue for offline sync
      addToSyncQueue(interviewIdRef.current, currentQuestion.qid, {
        approachText: userApproach,
        transcript: transcript,
        type: 'approach'
      });
      
      // Still update local state optimistically
      persistQuestionState(currentQuestion.qid, {
        approachText: userApproach,
        transcript: transcript,
        approachSubmitted: true,
        approachSubmittedAt: new Date().toISOString()
      });
      
      showMessage('Approach saved locally. Will sync when online.', 'warning');
      if (hasCodeEditor) {
        setCurrentStep('code');
      } else {
        if (currentQuestionIndex < interview.questions.length - 1) {
          setTimeout(() => {
            setCurrentQuestionIndex(prev => prev + 1);
          }, 1000);
        }
      }
    } finally {
      setIsSaving(false);
    }
  }, [currentQuestion, userApproach, transcript, persistQuestionState, aceEditor, hasCodeEditor, interview]);

  // Submit code - optimized to prevent flicker
  const submitCode = useCallback(async () => {
    const codeText = (userCode && userCode.trim()) ? userCode : (aceEditor ? aceEditor.getValue() : '');
    if (!currentQuestion || !interviewIdRef.current || !codeText.trim()) {
      showMessage('Please write code before submitting', 'error');
      return;
    }

    // Prevent multiple submits
    if (isSaving) return;
    
    setIsSaving(true);
    
    // Use requestAnimationFrame to batch state updates
    requestAnimationFrame(async () => {
      try {
        // Auto-detect language before submitting
        const detectedLang = detectLanguageFromCode(codeText) || codeLanguage;
        
        await interviewService.saveAnswer(interviewIdRef.current, {
        qid: currentQuestion.qid,
        userApproach: userApproach,
        userCode: codeText,
          codeLanguage: detectedLang, // Use detected language
          timeComplexity: timeComplexity,
          spaceComplexity: spaceComplexity,
        action: 'submit_question'
      });

        // Batch state updates
        persistQuestionState(currentQuestion.qid, {
          code: codeText,
          timeComplexity: timeComplexity,
          spaceComplexity: spaceComplexity,
          codeSubmitted: true,
          codeSubmittedAt: new Date().toISOString()
        });

      showMessage('Question submitted successfully!', 'success');
        
        // Move to next question or finish with delay to prevent flicker
        const nextIndex = currentQuestionIndex + 1;
        if (nextIndex < interview.questions.length) {
          setTimeout(() => {
            setCurrentQuestionIndex(nextIndex);
            setIsSaving(false);
          }, 500);
        } else {
          // All questions completed
          setIsSaving(false);
          showMessage('All questions completed! You can submit the interview.', 'success');
        }
      
    } catch (error) {
        console.error('Error submitting code:', error);
        setIsSaving(false);
      showMessage('Failed to submit question', 'error');
    }
    });
  }, [currentQuestion, userCode, userApproach, codeLanguage, timeComplexity, spaceComplexity, currentQuestionIndex, interview, persistQuestionState, isSaving, detectLanguageFromCode]);

  // Navigate to next question (one-way flow, no going back)
  const goNext = useCallback(() => {
    if (currentQuestionIndex < interview.questions.length - 1) {
      // Small delay to allow editor cleanup and prevent flicker
      setTimeout(() => {
        setCurrentQuestionIndex(prev => prev + 1);
      }, 200);
    }
  }, [currentQuestionIndex, interview]);

  // Unified handler for Next Question button
  const handleNextQuestion = useCallback(() => {
    if (!currentQuestion) return;
    if (hasCodeEditor) {
      if (!currentState?.approachSubmitted) {
        // Require approach first
        if (userApproach && userApproach.trim()) {
          submitApproach();
        } else {
          showMessage('Please provide and submit your approach to continue', 'error');
        }
        return;
      }
      if (!currentState?.codeSubmitted) {
        if ((userCode && userCode.trim()) || (aceEditor && aceEditor.getValue && aceEditor.getValue().trim())) {
          submitCode();
        } else {
          showMessage('Please write code or submit to continue', 'error');
        }
        return;
      }
      // Both steps submitted, go next
      goNext();
    } else {
      // Approach-only question
      if (!currentState?.approachSubmitted) {
        if (userApproach && userApproach.trim()) {
          submitApproach();
        } else {
          showMessage('Please provide and submit your approach to continue', 'error');
        }
        return;
      }
      goNext();
    }
  }, [currentQuestion, hasCodeEditor, currentState, userApproach, userCode, submitApproach, submitCode, goNext, aceEditor]);

  // Submit entire interview with robust retry logic and flicker prevention
  const submitInterview = async () => {
    if (!interview || interview.status !== 'in_progress' || submittingInterview) return;
    
    if (!confirm('Are you sure you want to submit this interview? This action cannot be undone.')) {
      return;
    }
    
    // Set submitting flag immediately to prevent duplicate submits and flicker
    setSubmittingInterview(true);
    setIsSaving(true);

    const interviewId = interview._id;
    const token = localStorage.getItem('prep_token');
    const payload = {
        finishNote: 'Interview completed by user'
    };

    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        console.log('Submitting interview attempt', attempt + 1, payload);
        
        const response = await interviewService.submitInterview(interviewId, payload);

        // Axios response structure: response.data contains the body, response.status contains status code
        const statusCode = response.status || response.response?.status || 200;
        const responseData = response.data || response.response?.data || {};
        
        console.log('submit response', statusCode, responseData);

        if (statusCode >= 200 && statusCode < 300) {
          // Update state once to prevent flicker
      setInterview(prev => ({ ...prev, status: 'submitted' }));
      showMessage('Interview submitted successfully! Grading in progress...', 'success');
      
          // Delay navigation to allow state to settle
      setTimeout(() => {
            setIsSaving(false);
            setSubmittingInterview(false);
        navigate('/history');
          }, 1000);
      
          return;
        } else if (statusCode >= 400 && statusCode < 500) {
          // Client error: don't retry
          const errorMsg = responseData?.error || responseData?.message || 'Failed to submit interview';
          showMessage(errorMsg, 'error');
          setIsSaving(false);
          setSubmittingInterview(false);
          
          // Save to local queue for manual retry
          const queueKey = 'prepMate:pendingSubmits';
          const pending = JSON.parse(localStorage.getItem(queueKey) || '[]');
          pending.push({ id: interviewId, payload, ts: Date.now() });
          localStorage.setItem(queueKey, JSON.stringify(pending));
          return;
        } else {
          // Server error: retry
          attempt++;
          const delay = 500 * Math.pow(2, attempt);
          console.log(`Retrying in ${delay}ms...`);
          await new Promise(r => setTimeout(r, delay));
        }
    } catch (error) {
        console.error('Submit error', error);
        
        // Check if it's a network error or axios error
        const statusCode = error.response?.status;
        const errorData = error.response?.data || {};
        
        if (statusCode >= 400 && statusCode < 500) {
          // Client error: don't retry
          const errorMsg = errorData?.error || errorData?.message || error.message || 'Failed to submit interview';
          showMessage(errorMsg, 'error');
          setIsSaving(false);
          setSubmittingInterview(false);
          
          // Save to local queue for manual retry
          const queueKey = 'prepMate:pendingSubmits';
          const pending = JSON.parse(localStorage.getItem(queueKey) || '[]');
          pending.push({ id: interviewId, payload, ts: Date.now() });
          localStorage.setItem(queueKey, JSON.stringify(pending));
          return;
        }
        
        attempt++;
        
        if (attempt < maxRetries) {
          const delay = 500 * Math.pow(2, attempt);
          console.log(`Retrying in ${delay}ms...`);
          await new Promise(r => setTimeout(r, delay));
        } else {
          // Final failure: save to queue
          const queueKey = 'prepMate:pendingSubmits';
          const pending = JSON.parse(localStorage.getItem(queueKey) || '[]');
          pending.push({ id: interviewId, payload, ts: Date.now() });
          localStorage.setItem(queueKey, JSON.stringify(pending));
          
          showMessage('Interview saved offline — will retry when online', 'warning');
          setIsSaving(false);
          setSubmittingInterview(false);
        }
      }
    }
    
    // Final cleanup if we exit the loop
    setIsSaving(false);
    setSubmittingInterview(false);
  };

  // Navigate to question - DISABLED: strictly sequential one-way flow
  // Questions are not clickable - only current question is visible
  const navigateToQuestion = (index) => {
    // No navigation allowed - one-way sequential flow only
    return;
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+Enter to submit approach
      if (e.ctrlKey && e.key === 'Enter' && currentStep === 'approach') {
        e.preventDefault();
        submitApproach();
      }
      // Ctrl+Shift+Enter to submit code
      if (e.ctrlKey && e.shiftKey && e.key === 'Enter' && currentStep === 'code') {
        e.preventDefault();
        submitCode();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, submitApproach, submitCode]);

  // Initialize Ace editor - only for code questions (always initialize when element exists)
  useEffect(() => {
    // Only initialize when we have code editor
    if (!hasCodeEditor || !currentQuestion) return;
    if (typeof window === 'undefined' || !window.ace) {
      console.warn('Ace editor library not loaded');
      return;
    }

    // Prevent multiple simultaneous initializations
    if (editorInitInProgressRef.current) return;
    
    const timer = setTimeout(() => {
      const editorElement = document.getElementById('aceEditor');
      if (!editorElement) {
        console.warn('Ace editor element not found in DOM');
        return;
      }

      // Only initialize once - check if already initialized
      if (aceEditor && isAceInitialized) {
        // Editor already initialized, just update content and state
        if (currentState) {
          // Only reset editor content when switching to a different question
          if (aceCurrentQidRef.current !== currentQuestion.qid) {
            const initialCode = currentState.code || '';
            const initialLang = currentState.codeLanguage || 'javascript';
            aceEditor.setValue(initialCode, -1);
            aceEditor.session.setMode(mapToAceMode(initialLang));
            aceCurrentQidRef.current = currentQuestion.qid;
          }

          // Set readonly state - allow editing if approach submitted AND on code step
          const shouldBeReadOnly = !(currentState.approachSubmitted && currentStep === 'code');
          aceEditor.setReadOnly(shouldBeReadOnly);
          
          // Focus editor if it's editable
          if (!shouldBeReadOnly && currentStep === 'code') {
            setTimeout(() => {
              aceEditor.focus();
            }, 100);
          }
        }
        return;
      }

      // Initialize editor only if not already initialized
      if (!aceEditor && !isAceInitialized) {
        editorInitInProgressRef.current = true;
        try {
          // Check if editor already exists and destroy it
          if (editorElement.classList && editorElement.classList.contains('ace_editor')) {
            try {
              const existingEditor = window.ace.edit('aceEditor');
              existingEditor.destroy();
            } catch (e) {
              // Ignore if destruction fails
            }
          }
          
          // Create new editor instance
          const editor = window.ace.edit('aceEditor');
      editor.setTheme('ace/theme/monokai');
      editor.setShowPrintMargin(false);
          editor.setOptions({ 
            fontSize: '13px',
            tabSize: 2,
            useSoftTabs: true,
            wrap: false
          });
      editor.setHighlightActiveLine(true);
          editor.setAutoScrollEditorIntoView(true);
          
          // Set initial readonly state - editable if approach submitted AND on code step
          const isEditable = currentState?.approachSubmitted === true && currentStep === 'code';
          editor.setReadOnly(!isEditable);
          
          // Debounce editor changes heavily to prevent flicker
          let changeTimer = null;
          const changeHandler = () => {
            const codeValue = editor.getValue();
            
            // Immediate state update for UI responsiveness
            setUserCode(codeValue);
            
            // Auto-detect language from code if code is substantial
            if (codeValue.trim().length > 20) {
              const detectedLang = detectLanguageFromCode(codeValue);
              if (detectedLang && detectedLang !== codeLanguage) {
                setCodeLanguage(detectedLang);
                editor.session.setMode(mapToAceMode(detectedLang));
              }
            }
            
            // Heavy debounce for persistence (only after user stops typing)
            if (changeTimer) {
              clearTimeout(changeTimer);
            }
            
            changeTimer = setTimeout(() => {
              if (currentState?.approachSubmitted && currentQuestion) {
                const detectedLang = detectLanguageFromCode(codeValue);
                persistQuestionState(currentQuestion.qid, {
                  code: codeValue,
                  codeLanguage: detectedLang || codeLanguage
                });
              }
            }, 2000); // Increased debounce to 2 seconds to prevent flicker
          };
          
          editor.session.on('change', changeHandler);

      setAceEditor(editor);
      setIsAceInitialized(true);
          editorInitInProgressRef.current = false;
          
          // Set initial content
          const initialCode = currentState?.code || '';
          const initialLang = currentState?.codeLanguage || 'javascript';
          editor.setValue(initialCode, -1);
          editor.session.setMode(mapToAceMode(initialLang));
          aceCurrentQidRef.current = currentQuestion.qid;
          
          // Focus if editable
          if (isEditable) {
            setTimeout(() => {
              editor.focus();
              editor.moveCursorTo(0, 0);
            }, 150);
          }
        } catch (error) {
          console.error('Error initializing Ace editor:', error);
          editorInitInProgressRef.current = false;
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [hasCodeEditor, currentQuestion, currentStep, currentState, aceEditor, isAceInitialized, persistQuestionState, detectLanguageFromCode, mapToAceMode]);

  // Update editor when code language changes - immediate update
  useEffect(() => {
    if (!aceEditor || !codeLanguage || !isAceInitialized) return;
    
    try {
      // Immediate language change for better UX
      const targetMode = mapToAceMode(codeLanguage);
      aceEditor.session.setMode(targetMode);
      
      // Persist after a short delay to avoid excessive writes
      if (languageChangeTimerRef.current) {
        clearTimeout(languageChangeTimerRef.current);
      }
      
      languageChangeTimerRef.current = setTimeout(() => {
        if (currentQuestion && aceEditor) {
          persistQuestionState(currentQuestion.qid, { codeLanguage });
        }
      }, 500);
    } catch (error) {
      console.error('Error changing language mode:', error);
    }
    
    return () => {
      if (languageChangeTimerRef.current) {
        clearTimeout(languageChangeTimerRef.current);
    }
    };
  }, [codeLanguage, aceEditor, isAceInitialized, currentQuestion, persistQuestionState]);

  const showMessage = (messageText, type = 'info') => {
    setMessage(messageText);
    setMessageType(type);
    
    setTimeout(() => {
      setMessage(null);
    }, 3000);
  };

  // Update editor readonly state when approach is submitted
  useEffect(() => {
    if (!aceEditor || !isAceInitialized || !hasCodeEditor) return;
    
    const isEditable = currentState?.approachSubmitted === true && currentStep === 'code';
    aceEditor.setReadOnly(!isEditable);
    
    if (isEditable && currentStep === 'code') {
      setTimeout(() => {
        aceEditor.focus();
      }, 100);
    }
  }, [currentState?.approachSubmitted, currentStep, aceEditor, isAceInitialized, hasCodeEditor]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      if (questionTimerIntervalRef.current) {
        clearInterval(questionTimerIntervalRef.current);
      }
      if (languageChangeTimerRef.current) {
        clearTimeout(languageChangeTimerRef.current);
      }
      // Cleanup debounce timers
      Object.values(persistDebounceTimerRef.current).forEach(timer => {
        if (timer) clearTimeout(timer);
      });
      persistDebounceTimerRef.current = {};
      // Cleanup editor on unmount
      if (aceEditor && isAceInitialized) {
        try {
          aceEditor.destroy();
        } catch (e) {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '1.2rem'
      }}>
        Loading interview...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '1.2rem',
        color: 'red'
      }}>
        {error}
      </div>
    );
  }

  if (!interview || !currentQuestion) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '1.2rem'
      }}>
        No interview data available
      </div>
    );
  }

  const isApproachSubmitted = currentState?.approachSubmitted || false;
  const isCodeSubmitted = currentState?.codeSubmitted || false;
  const progress = ((currentQuestionIndex + 1) / interview.questions.length) * 100;
  
  // Consider both state and live Ace editor value to decide if code input exists
  const hasCodeInput = Boolean(
    (userCode && userCode.trim()) ||
    (aceEditor && aceEditor.getValue && aceEditor.getValue().trim())
  );
  
  // Questions are NOT clickable - strictly sequential one-way flow
  // Sidebar is for display only
  
  const isQuestionCompleted = (index) => {
    const q = interview.questions[index];
    const state = questionStates[q.qid];
    return state?.approachSubmitted && state?.codeSubmitted;
  };

  return (
    <>
      <MessageToast message={message} messageType={messageType} />

      <PageLayout title="Interview in Progress" disableHero={true}>
       <div className="interview-hero">
  <h1>Interview in Progress</h1>
  <p>
            Sequential problem-solving — complete each question step by step.
            Submit your approach to unlock the code editor.
  </p>
 </div>
        
        <StatusBadge status={interview.status} />
        
        <div className="interview-timer">
          <span className="timer-label">Session Time</span>
          <span className="timer-value">{timer}</span>
          <span className="timer-label" style={{ marginLeft: '1rem' }}>Question Time</span>
          <span className="timer-value">{questionTimer}</span>
        </div>

        {/* Progress bar */}
        <div className="progress-container">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${progress}%` }}
            ></div>
                  </div>
          <span className="progress-text">
            Question {currentQuestionIndex + 1} of {interview.questions.length}
          </span>
          </div>

        <div id="interviewContainer">
          <div id="questionContent">
            <div id="questionPrompt">
              <h4>{currentQuestion.prompt}</h4>
              {currentQuestion.languageHint && (
                <p><strong>Language Hint:</strong> {currentQuestion.languageHint}</p>
              )}
            </div>

            {/* Approach Step - keep mounted to prevent flicker */}
            <div id="approachBox" className={`tab-content ${currentStep === 'approach' ? 'active' : 'hidden'}`}>
                <div className="step-indicator">
                  <span className="step-label">Step 1: Approach</span>
                  {isApproachSubmitted && <span className="step-check">✓ Submitted</span>}
                </div>
                <div className="mic-controls-container">
                  {speechSupported ? (
                    <>
                      <MicToggle 
                        listening={micListening || listening}
                        onToggle={handleMicToggle}
                        disabled={isApproachSubmitted}
                      />
                      {listening && (
                        <span className="mic-status mic-status-listening">
                          Recording... click to stop
                        </span>
                      )}
                      {speechError && (
                        <span className="mic-status mic-status-error" role="alert">
                          {speechError}
                        </span>
                      )}
                      {interimText && !speechError && (
                        <div className="interim-transcript-chip">
                          Interim: {interimText}
            </div>
                      )}
                    </>
                  ) : (
                    <span className="mic-status">Speech recognition not supported</span>
              )}
            </div>
                  <textarea
                    id="notepad"
                  placeholder="Describe your approach here... You can type or use the microphone toggle."
                    value={userApproach}
                  onChange={(e) => {
                    setUserApproach(e.target.value);
                    persistQuestionState(currentQuestion.qid, { approachText: e.target.value });
                  }}
                    rows="10"
                  disabled={isApproachSubmitted}
                  aria-label="Approach input"
                  aria-describedby="approach-hint"
                  />
                <div id="approach-hint" className="sr-only">
                  Describe your approach to solving this problem. You can type or use the microphone toggle to speak.
                </div>
                <div className="action-buttons-group">
                  <ActionButton 
                    variant="primary"
                    onClick={submitApproach}
                    disabled={!userApproach.trim() || isSaving || isApproachSubmitted}
                    className="btn-primary"
                  >
                    {isSaving ? 'Saving...' : isApproachSubmitted ? 'Approach Submitted' : 'Submit Approach'}
                  </ActionButton>
                  <span className="hint-text">Press Ctrl+Enter to submit</span>
                </div>
            </div>

            {/* Code Step - only show for code questions, keep editor mounted */}
            {hasCodeEditor && (
              <div id="codeBox" className={`tab-content ${currentStep === 'code' ? 'active' : 'hidden'}`}>
                <div className="step-indicator">
                  <span className="step-label">Step 2: Code</span>
                  {!isApproachSubmitted && (
                    <span className="step-warning">Submit your approach to unlock the editor</span>
                  )}
                  {isCodeSubmitted && <span className="step-check">✓ Submitted</span>}
                </div>
                  <div id="codeControls">
                    <select 
                      id="languageSelect" 
                      value={codeLanguage}
                    onChange={(e) => {
                      const newLang = e.target.value;
                      setCodeLanguage(newLang);
                      // Immediately update editor if it exists
                      if (aceEditor && isAceInitialized) {
                        try {
                          aceEditor.session.setMode(mapToAceMode(newLang));
                          // Persist immediately
                          if (currentQuestion) {
                            persistQuestionState(currentQuestion.qid, { codeLanguage: newLang });
                          }
                        } catch (err) {
                          console.error('Error setting language mode:', err);
                        }
                      }
                    }}
                    disabled={!isApproachSubmitted || isCodeSubmitted}
                    aria-label="Select programming language"
                    style={{ cursor: isApproachSubmitted && !isCodeSubmitted ? 'pointer' : 'not-allowed' }}
                    >
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python</option>
                      <option value="java">Java</option>
                      <option value="cpp">C++</option>
                      <option value="csharp">C#</option>
                      <option value="go">Go</option>
                    </select>
                  </div>
                <div id="aceEditorContainer" style={{ position: 'relative' }}>
                  {!isApproachSubmitted && (
                    <div className="editor-overlay">
                      <div className="editor-overlay-content">
                        <p>Editor locked — submit your approach to begin coding</p>
                        <button 
                          className="btn-overlay"
                          onClick={() => setCurrentStep('approach')}
                        >
                          Go to Approach
                        </button>
                      </div>
                </div>
              )}
                  <div 
                    id="aceEditor" 
                    style={{height: '400px', width: '100%'}}
                    role="textbox"
                    aria-label="Code editor"
                    aria-readonly={!isApproachSubmitted}
                    tabIndex={isApproachSubmitted ? 0 : -1}
                  ></div>
            </div>

                {/* Complexity Input Boxes */}
                <div className="complexity-container">
                  <div className="complexity-input-group">
                    <label htmlFor="timeComplexity" className="complexity-label">
                      Time Complexity
                    </label>
                    <input
                      id="timeComplexity"
                      type="text"
                      className="complexity-input"
                      placeholder="e.g., O(n), O(n log n), O(n²)"
                      value={timeComplexity}
                      onChange={(e) => {
                        setTimeComplexity(e.target.value);
                        // Debounced persistence handled by persistQuestionState
                        persistQuestionState(currentQuestion.qid, { timeComplexity: e.target.value });
                      }}
                      disabled={!isApproachSubmitted || isCodeSubmitted}
                      aria-label="Time complexity"
                    />
                  </div>
                  <div className="complexity-input-group">
                    <label htmlFor="spaceComplexity" className="complexity-label">
                      Space Complexity
                    </label>
                    <input
                      id="spaceComplexity"
                      type="text"
                      className="complexity-input"
                      placeholder="e.g., O(1), O(n), O(n²)"
                      value={spaceComplexity}
                      onChange={(e) => {
                        setSpaceComplexity(e.target.value);
                        // Debounced persistence handled by persistQuestionState
                        persistQuestionState(currentQuestion.qid, { spaceComplexity: e.target.value });
                      }}
                      disabled={!isApproachSubmitted || isCodeSubmitted}
                      aria-label="Space complexity"
                    />
                  </div>
                </div>
                
                <div className="action-buttons-group">
                  {isApproachSubmitted && !isCodeSubmitted && (
                    <>
                      <ActionButton 
                        variant="secondary"
                        onClick={() => setCurrentStep('approach')}
                        className="btn-secondary"
                      >
                        Back to Approach
                      </ActionButton>
              <ActionButton 
                variant="primary"
                        onClick={submitCode}
                        disabled={isSaving || isCodeSubmitted}
                className="btn-primary"
              >
                        {isSaving ? 'Submitting...' : isCodeSubmitted ? 'Submitted' : 'Submit Code'}
              </ActionButton>
                      <span className="hint-text">Press Ctrl+Shift+Enter to submit</span>
                    </>
              )}
            </div>
              </div>
            )}

            <div id="actionButtons">
          <ActionButton 
            variant="primary"
            onClick={handleNextQuestion}
            className="btn-primary"
            disabled={
              isSaving || submittingInterview ||
              (currentQuestionIndex >= interview.questions.length - 1)
            }
          >
            Next Question
          </ActionButton>
          <ActionButton 
            variant="secondary"
            onClick={submitInterview}
            className="btn-secondary"
            disabled={interview.status !== 'in_progress' || isSaving || submittingInterview}
          >
            {submittingInterview || isSaving ? 'Submitting...' : 
             interview.status === 'graded' ? 'Interview Graded' : 
             interview.status === 'submitted' ? 'Interview Submitted' : 
             'Submit Interview'}
          </ActionButton>
        </div>
          </div>
        </div>
      </PageLayout>
    </>
  );
}