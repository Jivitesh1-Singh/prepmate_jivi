/**
 * Storage utility for persisting interview question data
 * Uses localStorage with optimistic updates and server sync
 */

const STORAGE_PREFIX = 'prepMate:interview';

/**
 * Get storage key for a specific question
 */
function getStorageKey(interviewId, qid) {
  return `${STORAGE_PREFIX}:${interviewId}:question:${qid}`;
}

/**
 * Load question state from localStorage
 */
export function loadQuestionState(interviewId, qid) {
  try {
    const key = getStorageKey(interviewId, qid);
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error loading question state from localStorage:', error);
  }
  return null;
}

/**
 * Save question state to localStorage
 */
export function saveQuestionState(interviewId, qid, state) {
  try {
    const key = getStorageKey(interviewId, qid);
    const data = {
      ...state,
      lastSaved: new Date().toISOString()
    };
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('Error saving question state to localStorage:', error);
    return false;
  }
}

/**
 * Get question state structure
 */
export function createQuestionState() {
  return {
    approachText: '',
    transcript: '',
    approachSubmitted: false,
    approachSubmittedAt: null,
    code: '',
    codeSubmitted: false,
    codeSubmittedAt: null,
    codeLanguage: 'javascript',
    timeComplexity: '',
    spaceComplexity: '',
    timeSpentOnApproach: 0,
    timeSpentOnCode: 0
  };
}

/**
 * Load all question states for an interview
 */
export function loadAllQuestionStates(interviewId) {
  try {
    const states = {};
    const keys = Object.keys(localStorage);
    const prefix = `${STORAGE_PREFIX}:${interviewId}:question:`;
    
    keys.forEach(key => {
      if (key.startsWith(prefix)) {
        const qid = key.replace(prefix, '');
        const stored = localStorage.getItem(key);
        if (stored) {
          try {
            states[qid] = JSON.parse(stored);
          } catch (e) {
            console.error(`Error parsing state for ${qid}:`, e);
          }
        }
      }
    });
    
    return states;
  } catch (error) {
    console.error('Error loading all question states:', error);
    return {};
  }
}

/**
 * Clear question state from localStorage
 */
export function clearQuestionState(interviewId, qid) {
  try {
    const key = getStorageKey(interviewId, qid);
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Error clearing question state:', error);
    return false;
  }
}

/**
 * Queue for offline sync (simple implementation)
 */
const SYNC_QUEUE_KEY = 'prepMate:syncQueue';

export function addToSyncQueue(interviewId, qid, data) {
  try {
    const queue = JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
    queue.push({
      interviewId,
      qid,
      data,
      timestamp: new Date().toISOString(),
      retries: 0
    });
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    return true;
  } catch (error) {
    console.error('Error adding to sync queue:', error);
    return false;
  }
}

export function getSyncQueue() {
  try {
    return JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
  } catch (error) {
    console.error('Error getting sync queue:', error);
    return [];
  }
}

export function removeFromSyncQueue(index) {
  try {
    const queue = getSyncQueue();
    queue.splice(index, 1);
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    return true;
  } catch (error) {
    console.error('Error removing from sync queue:', error);
    return false;
  }
}
