const Test = require('../models/Test');
const User = require('../models/User');
const { gradeTestAnswers } = require('../services/openai');

// Start a new test
exports.startTest = async (req, res) => {
  try {
    const { title, type, questions, timeLimitSec, company } = req.body;
    
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Questions array is required' });
    }

    // Create test with questions
    const test = await Test.create({
      userId: req.userId,
      title: title || 'Quick Quiz',
      type: type || 'custom',
      company: company || null,
      questions: questions.map(q => ({
        qid: q.qid || `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        question: q.question,
        topic: q.topic || 'general',
        difficulty: q.difficulty || 'medium',
        expected_answer: q.expected_answer || '',
        rubric_points: q.rubric_points || []
      })),
      timeLimitSec: timeLimitSec || 600, // 10 minutes default
      startedAt: new Date()
    });

    res.json({ 
      test,
      message: 'Test started successfully',
      timeRemaining: timeLimitSec || 600
    });
  } catch (err) {
    console.error('Error starting test:', err);
    res.status(500).json({ error: err.message });
  }
};

// Save in-progress answers for a test
exports.saveProgress = async (req, res) => {
  try {
    const testId = req.params.id;
    const { answers, startedAt } = req.body; // answers: [{ qid, userAnswer, answeredAt? }]
    if (!Array.isArray(answers)) {
      return res.status(400).json({ error: 'answers array is required' });
    }

    const test = await Test.findOne({ _id: testId, userId: req.userId });
    if (!test) return res.status(404).json({ error: 'Test not found' });

    // Update each answer (match by qid)
    const qMap = new Map(test.questions.map(q => [q.qid, q]));
    answers.forEach(a => {
      if (!a.qid) return;
      const q = qMap.get(a.qid);
      if (q) {
        if (typeof a.userAnswer !== 'undefined') q.userAnswer = a.userAnswer;
        if (a.answeredAt) q.answeredAt = new Date(a.answeredAt);
      }
    });

    // Set startedAt if provided and not already set
    if (startedAt && !test.startedAt) {
      test.startedAt = new Date(startedAt);
    }

    await test.save();

    res.json({ success: true, testId: test._id, savedAt: new Date(), questions: test.questions.map(q => ({ qid: q.qid, userAnswer: q.userAnswer })) });
  } catch (err) {
    console.error('Error saving test progress:', err);
    res.status(500).json({ error: err.message });
  }
};

// Submit test answers
exports.submitTest = async (req, res) => {
  try {
    const { id } = req.params;
    const { answers } = req.body; // array of {qid, userAnswer}
    
    if (!Array.isArray(answers)) {
      return res.status(400).json({ error: 'Answers array is required' });
    }

    const test = await Test.findById(id);
    if (!test) {
      return res.status(404).json({ error: 'Test not found' });
    }
    
    if (!test.userId.equals(req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (test.submittedAt) {
      return res.status(400).json({ error: 'Test already submitted' });
    }

    // Attach user answers to questions
    const questionMap = new Map(test.questions.map(q => [q.qid, q]));
    answers.forEach(answer => {
      if (questionMap.has(answer.qid)) {
        const question = questionMap.get(answer.qid);
        question.userAnswer = answer.userAnswer || '';
      }
    });

    // Calculate test duration
    test.submittedAt = new Date();
    test.durationSec = Math.max(0, Math.floor((test.submittedAt - test.startedAt) / 1000));

    // Grade the test using OpenAI
    const gradingPayload = test.questions.map(q => ({
      qid: q.qid,
      question: q.question,
      expected_answer: q.expected_answer,
      userAnswer: q.userAnswer || ''
    }));

    const gradingResults = await gradeTestAnswers(gradingPayload);

    // Apply scores and feedback, handling needs_manual_review cases
    const scoreMap = new Map(gradingResults.map(r => [r.qid, r]));
    let totalScore = 0;
    let scoredQuestions = 0;
    
    test.questions = test.questions.map(q => {
      const grading = scoreMap.get(q.qid) || { score: null, feedback: 'needs_manual_review' };
      q.score = grading.score !== null ? Number(grading.score) : null;
      q.feedback = grading.feedback || 'needs_manual_review';
      q.gradingStatus = grading.score === null ? 'needs_manual_review' : 'graded';
      q.gradedAt = new Date();
      
      // Only count non-null scores in total
      if (q.score !== null) {
        totalScore += q.score;
        scoredQuestions++;
      }
      
      return q;
    });

    test.totalScore = scoredQuestions > 0 ? totalScore : 0;
    test.maxPossibleScore = test.questions.length;

    await test.save();

    // Add test to user's interview history
    await User.findByIdAndUpdate(req.userId, { 
      $push: { interviewIds: test._id } 
    });

    res.json({ 
      test,
      message: 'Test submitted successfully',
      score: totalScore,
      maxScore: test.maxPossibleScore,
      percentage: Math.round((totalScore / test.maxPossibleScore) * 100)
    });

  } catch (err) {
    console.error('Error submitting test:', err);
    res.status(500).json({ error: err.message });
  }
};

// Get test details
exports.getTest = async (req, res) => {
  try {
    const { id } = req.params;
    const test = await Test.findById(id);
    
    if (!test) {
      return res.status(404).json({ error: 'Test not found' });
    }
    
    if (!test.userId.equals(req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ test });
  } catch (err) {
    console.error('Error getting test:', err);
    res.status(500).json({ error: err.message });
  }
};

// Get user's test history
exports.getUserTests = async (req, res) => {
  try {
    const tests = await Test.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .select('title type totalScore maxPossibleScore submittedAt durationSec')
      .limit(20);

    res.json({ tests });
  } catch (err) {
    console.error('Error getting user tests:', err);
    res.status(500).json({ error: err.message });
  }
};
