const Interview = require("../models/Interview");
const User = require("../models/User");
const { generateInterviewQuestions, gradeInterviewAnswers, generateQuestionHint } = require("../services/openai");

exports.startInterview = async (req, res) => {
  try {
    const { topic, difficulty, company } = req.body;
    const session = await Interview.create({
      userId: req.userId,
      topic: topic || "general",
      difficulty: difficulty || "medium",
      company: company || null,
      questions: [],
    });
    await User.findByIdAndUpdate(req.userId, {
      $push: { interviewIds: session._id },
    });
    res.json({ interview: session });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to start interview" });
  }
};

exports.startInterviewWithAI = async (req, res) => {
  try {
    const { source, topic, difficulty } = req.body;
    
    if (!source || !['resume', 'topic'].includes(source)) {
      return res.status(400).json({ error: "Source must be 'resume' or 'topic'" });
    }

    let resumeText = null;
    if (source === 'resume') {
      const user = await User.findById(req.userId);
      if (!user || !user.resumeText) {
        return res.status(400).json({ error: "No resume found. Please upload a resume first." });
      }
      resumeText = user.resumeText;
    } else if (source === 'topic' && !topic) {
      return res.status(400).json({ error: "Topic is required when source is 'topic'" });
    }

    let questions;
    let aiRaw = null;
    try {
      const gen = await generateInterviewQuestions(source, resumeText, topic, difficulty);
      questions = gen?.questions || [];
      aiRaw = gen?.aiRaw || null;
    } catch (genErr) {
      console.error('OpenAI generation failed, using fallback questions:', genErr);
      questions = [];
    }

    const topicLabel = topic || (source === 'resume' ? 'resume-based' : 'general');
    const resumeFillers = [
      { qid: `resume1_${Date.now()}`, role: 'resume', prompt: 'From your resume, describe one project in detail: architecture, key technical decisions, and trade-offs.', languageHint: '', expected_answer: 'High-level design; rationale; trade-offs; results', rubric: ['Architecture','Rationale','Results'] },
      { qid: `resume2_${Date.now()}`, role: 'resume', prompt: 'Pick a core skill from your resume (e.g., React/Node/AWS) and discuss a challenging issue you solved with it.', languageHint: '', expected_answer: 'Problem; approach; tools; outcome', rubric: ['Problem-solving','Technical depth','Outcome'] },
      { qid: `resume3_${Date.now()}`, role: 'resume', prompt: 'Explain an optimization or performance improvement you implemented in a resume project. What metrics improved?', languageHint: '', expected_answer: 'Bottleneck; technique; before/after; measurement', rubric: ['Impact','Measurement','Reasoning'] },
      { qid: `resume4_${Date.now()}`, role: 'resume', prompt: 'Describe how you collaborated with others on a resume project and the technical decisions you influenced.', languageHint: '', expected_answer: 'Collaboration; decision influence; trade-offs; result', rubric: ['Communication','Ownership','Outcome'] }
    ];
    const dsaFillers = [
      { qid: `warmup_${Date.now()}`, role: 'warmup', prompt: `Tell me briefly about your experience related to ${topicLabel}.`, languageHint: '', expected_answer: 'Concise overview; relevant projects; key skills', rubric: ['Relevant summary','Clear communication','Highlights impact'] },
      { qid: `behavioral_${Date.now()}`, role: 'behavioral', prompt: 'Describe a challenging problem you faced and how you resolved it.', languageHint: '', expected_answer: 'STAR format; concrete actions; measurable outcome', rubric: ['Situation/Task','Action','Result'] },
      { qid: `dsa1_${Date.now()}`, role: 'dsa', prompt: `DSA: Explain and implement a solution for Two Sum. Discuss time/space tradeoffs.`, languageHint: 'Any', expected_answer: 'Hash map O(n); edge cases; complexity', rubric: ['Correctness','Complexity','Edge cases'] },
      { qid: `dsa2_${Date.now()}`, role: 'dsa', prompt: `DSA: Given a string, find the length of the longest substring without repeating characters.`, languageHint: 'Any', expected_answer: 'Sliding window O(n); track last index', rubric: ['Correctness','Complexity','Clarity'] }
    ];
    const fillerPool = source === 'resume' ? resumeFillers : dsaFillers;

    if (!Array.isArray(questions)) questions = [];
    if (questions.length < 4) {
      for (let i = questions.length; i < 4; i++) questions.push(fillerPool[i]);
    }
    if (questions.length > 4) questions = questions.slice(0, 4);

    questions.forEach(question => {
      if (question.expected_answer && Array.isArray(question.expected_answer)) {
        question.expected_answer = question.expected_answer.join('; ');
      }
    });

    const interview = await Interview.create({
      userId: req.userId,
      source,
      topic: topic || (source === 'resume' ? 'resume-based' : topic),
      difficulty: difficulty || 'medium',
      questions,
      startedAt: new Date(),
      status: 'in_progress',
      aiRaw
    });

    await User.findByIdAndUpdate(req.userId, {
      $push: { interviewIds: interview._id },
    });

    res.json({ interview });
  } catch (err) {
    console.error('Error starting interview with AI:', err);
    res.status(500).json({ error: "Failed to start interview" });
  }
};

exports.getInterview = async (req, res) => {
  try {
    const { id } = req.params;
    const interview = await Interview.findById(id);
    if (!interview) return res.status(404).json({ error: "Not found" });
    if (!interview.userId.equals(req.userId))
      return res.status(403).json({ error: "Forbidden" });
    res.json({ interview });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.saveAnswer = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      prompt,
      type,
      userAnswerText,
      userCode,
      codeLanguage,
      audioUrl,
      timeTakenSec,
    } = req.body;
    const update = {
      $push: {
        questions: {
          qid: `q_${Date.now()}`,
          prompt,
          type,
          userAnswerText,
          userCode,
          codeLanguage,
          audioUrl,
          timeTakenSec,
        },
      },
    };
    const interview = await Interview.findByIdAndUpdate(id, update, {
      new: true,
    });
    res.json({ interview });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save answer" });
  }
};

exports.saveQuestionAnswer = async (req, res) => {
  try {
    const { id } = req.params;
    const { qid, userApproach, userCode, codeLanguage, timeComplexity, spaceComplexity, action } = req.body;

    if (!qid) {
      return res.status(400).json({ error: "Question ID is required" });
    }

    const updateData = {};
    
    const interview = await Interview.findById(id).select('userId questions.qid questions.startAt');
    if (!interview) {
      return res.status(404).json({ error: "Interview not found" });
    }

    if (!interview.userId.equals(req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const questionIndex = interview.questions.findIndex(q => q.qid === qid);
    if (questionIndex === -1) {
      return res.status(404).json({ error: "Question not found" });
    }

    if (userApproach !== undefined) updateData[`questions.${questionIndex}.userApproach`] = userApproach;
    if (userCode !== undefined) updateData[`questions.${questionIndex}.userCode`] = userCode;
    if (codeLanguage !== undefined) updateData[`questions.${questionIndex}.codeLanguage`] = codeLanguage;
    if (timeComplexity !== undefined) updateData[`questions.${questionIndex}.timeComplexity`] = timeComplexity;
    if (spaceComplexity !== undefined) updateData[`questions.${questionIndex}.spaceComplexity`] = spaceComplexity;

    if (action === 'submit_question') {
      const now = new Date();
      updateData[`questions.${questionIndex}.answeredAt`] = now;
      
      if (interview.questions[questionIndex].startAt) {
        const timeTaken = Math.floor((now - interview.questions[questionIndex].startAt) / 1000);
        updateData[`questions.${questionIndex}.timeTakenSec`] = timeTaken;
      }
    }

    const updatedInterview = await Interview.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, select: 'questions' }
    );

    const updatedQuestion = updatedInterview.questions.find(q => q.qid === qid);
    res.json({ question: updatedQuestion });
  } catch (err) {
    console.error('Error saving question answer:', err);
    res.status(500).json({ error: "Failed to save answer" });
  }
};

exports.saveApproach = async (req, res) => {
  try {
    const { id, qid } = req.params;
    const { approachText, transcript } = req.body;

    if (!qid) {
      return res.status(400).json({ error: "Question ID is required" });
    }

    const interview = await Interview.findById(id).select('userId questions.qid questions.userApproach questions.startAt');
    if (!interview) {
      return res.status(404).json({ error: "Interview not found" });
    }

    if (!interview.userId.equals(req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const questionIndex = interview.questions.findIndex(q => q.qid === qid);
    if (questionIndex === -1) {
      return res.status(404).json({ error: "Question not found" });
    }

    const updateData = {};
    if (approachText !== undefined) {
      updateData[`questions.${questionIndex}.userApproach`] = approachText;
    }
    if (transcript !== undefined && transcript) {
      const currentApproach = interview.questions[questionIndex].userApproach || '';
      if (!currentApproach.includes(transcript)) {
        updateData[`questions.${questionIndex}.userApproach`] = 
          currentApproach + (currentApproach ? ' ' : '') + transcript;
      }
    }

    const now = new Date();
    updateData[`questions.${questionIndex}.approachSubmittedAt`] = now;
    
    if (!interview.questions[questionIndex].startAt) {
      updateData[`questions.${questionIndex}.startAt`] = now;
    }

    const updatedInterview = await Interview.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, select: 'questions' }
    );

    const updatedQuestion = updatedInterview.questions.find(q => q.qid === qid);
    res.json({ 
      question: updatedQuestion,
      message: "Approach saved successfully"
    });
  } catch (err) {
    console.error('Error saving approach:', err);
    res.status(500).json({ error: "Failed to save approach" });
  }
};

exports.submitInterview = async (req, res) => {
  try {
    const { id } = req.params;
    const { finishNote } = req.body;

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json({ error: "Interview not found" });
    }

    if (!interview.userId.equals(req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (interview.status !== 'in_progress') {
      return res.status(400).json({ error: "Interview already submitted or graded" });
    }

    const endedAt = new Date();
    await Interview.findByIdAndUpdate(id, {
      endedAt,
      status: 'submitted'
    });

    const questionsForGrading = interview.questions.map(q => ({
      qid: q.qid,
      prompt: q.prompt,
      expected_answer: q.expected_answer,
      userApproach: q.userApproach || '',
      userCode: q.userCode || ''
    }));

    const gradingResults = await gradeInterviewAnswers(questionsForGrading);
    
    const updatePromises = gradingResults.map(result => {
      const questionIndex = interview.questions.findIndex(q => q.qid === result.qid);
      if (questionIndex !== -1) {
        const updateData = {
          [`questions.${questionIndex}.aiFeedback`]: result.feedback,
          [`questions.${questionIndex}.score`]: result.score,
          [`questions.${questionIndex}.gradingStatus`]: result.score === null ? 'needs_manual_review' : 'graded',
          [`questions.${questionIndex}.gradedAt`]: new Date()
        };
        
        if (result.score === null) {
          updateData[`questions.${questionIndex}.gradeRawResponsePreview`] = result.feedback;
        }
        
        return Interview.findByIdAndUpdate(id, { $set: updateData });
      }
    });

    await Promise.all(updatePromises.filter(Boolean));

    const updatedInterview = await Interview.findById(id);
    const numQuestions = updatedInterview.questions?.length || 0;
    const scoredQuestions = updatedInterview.questions.filter(q => q.score !== null && q.score !== undefined);
    const totalScore = scoredQuestions.length > 0
      ? scoredQuestions.reduce((sum, q) => sum + q.score, 0) / scoredQuestions.length
      : 0;

    const finalInterview = await Interview.findByIdAndUpdate(id, {
      totalScore: Math.round(totalScore * 100) / 100, 
      status: 'graded'
    }, { new: true });

    res.json({ interview: finalInterview });
  } catch (err) {
    console.error('Error submitting interview:', err);
    res.status(500).json({ error: "Failed to submit interview" });
  }
};

exports.getHint = async (req, res) => {
  try {
    const { id } = req.params;
    const { qid } = req.body;

    if (!qid) {
      return res.status(400).json({ error: "Question ID is required" });
    }

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json({ error: "Interview not found" });
    }

    if (!interview.userId.equals(req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const hintCount = interview.questions.reduce((count, q) => {
      return count + (q.hintCount || 0);
    }, 0);

    if (hintCount >= 3) {
      return res.status(429).json({ error: "Maximum hints (3) reached for this interview" });
    }

    const question = interview.questions.find(q => q.qid === qid);
    if (!question) {
      return res.status(404).json({ error: "Question not found" });
    }

    const hint = await generateQuestionHint(question.prompt);

    const questionIndex = interview.questions.findIndex(q => q.qid === qid);
    await Interview.findByIdAndUpdate(id, {
      $inc: { [`questions.${questionIndex}.hintCount`]: 1 }
    });

    res.json({ hint });
  } catch (err) {
    console.error('Error getting hint:', err);
    res.status(500).json({ error: "Failed to get hint" });
  }
};

exports.deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;

    const interview = await Interview.findById(id);
    if (!interview) {
      return res.status(404).json({ error: "Interview not found" });
    }

    if (!interview.userId.equals(req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await Interview.findByIdAndDelete(id);

    await User.findByIdAndUpdate(req.userId, {
      $pull: { interviewIds: id }
    });

    res.json({ message: "Interview deleted successfully" });
  } catch (err) {
    console.error('Error deleting interview:', err);
    res.status(500).json({ error: "Failed to delete interview" });
  }
};