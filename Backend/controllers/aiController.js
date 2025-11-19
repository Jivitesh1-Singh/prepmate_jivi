const User = require("../models/User");
const { 
  generateResumeQuestions, 
  extractSkillsFromResume, 
  generateInterviewFeedback,
  parseResumeSkillsAndProjects,
  generateResumeQuizQuestions,
  generateTopicQuizQuestions
} = require("../services/openai");
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

exports.generateQuestions = async (req, res) => {
  try {
    const { jobTitle, company } = req.body;
    const user = await User.findById(req.userId);
    
    if (!user || !user.resumeText) {
      return res.status(400).json({ 
        error: "No resume found. Please upload your resume first." 
      });
    }

    const promptJobTitle = company ? `${jobTitle || 'General'} (Company: ${company})` : jobTitle;
    const questions = await generateResumeQuestions(user.resumeText, promptJobTitle);
    
    res.json({ 
      questions,
      jobTitle: jobTitle || 'General',
      company: company || null,
      resumeLength: user.resumeText.length
    });
  } catch (err) {
    console.error('Error generating questions:', err);
    res.status(500).json({ error: "Failed to generate questions" });
  }
};

exports.getFeedback = async (req, res) => {
  try {
    const { question, answer } = req.body;
    
    if (!question || !answer) {
      return res.status(400).json({ 
        error: "Question and answer are required" 
      });
    }

    const user = await User.findById(req.userId);
    const resumeContext = user?.resumeText || '';

    const feedback = await generateInterviewFeedback(
      question, 
      answer, 
      resumeContext
    );
    
    res.json({ 
      feedback,
      question,
      answerLength: answer.length
    });
  } catch (err) {
    console.error('Error generating feedback:', err);
    res.status(500).json({ error: "Failed to generate feedback" });
  }
};

function extractSkillsFromText(text) {
  const skillCandidates = [];
  const skillKeywords = ['Python','JavaScript','Java','C++','SQL','MySQL','MongoDB','React','Node','Express','TensorFlow','PyTorch','Machine Learning','NLP','Docker','Kubernetes','AWS','GCP','Azure'];
  for (const kw of skillKeywords) {
    if (text.indexOf(kw) !== -1) skillCandidates.push(kw);
  }
  const skillsSectionMatch = text.match(/skills[:\r\n\s]+([\s\S]{0,500})/i);
  if (skillsSectionMatch) {
    const section = skillsSectionMatch[1].slice(0,400);
    const words = section.split(/[,\n\/]/).map(s => s.trim()).filter(Boolean);
    skillCandidates.push(...words);
  }
  return Array.from(new Set(skillCandidates)).slice(0,50);
}

exports.parseResumePreview = async (req, res) => {
  try {
    if (!req.files || !req.files.resume) {
      return res.status(400).json({ error: 'resume file is required' });
    }
    const file = req.files.resume;
    const buffer = file.data;

    let text = '';
    if (file.mimetype === 'application/pdf' || (file.name && file.name.endsWith('.pdf'))) {
      const data = await pdfParse(buffer);
      text = data.text || '';
    } else if ((file.name && file.name.endsWith('.docx')) || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value || '';
    } else {
      text = buffer.toString('utf8');
    }

    const preview = (text || '').trim().slice(0, 4000);
    const skills = extractSkillsFromText(text || '');

    res.json({ success: true, preview, skills });
  } catch (err) {
    console.error('parseResumePreview error', err);
    res.status(500).json({ error: err.message });
  }
};

exports.extractSkills = async (req, res) => {
  try {
    const { resumeText } = req.body;
    
    if (!resumeText) {
      return res.status(400).json({ 
        error: "Resume text is required" 
      });
    }

    const skills = await extractSkillsFromResume(resumeText);
    
    res.json({ 
      skills,
      textLength: resumeText.length
    });
  } catch (err) {
    console.error('Error extracting skills:', err);
    res.status(500).json({ error: "Failed to extract skills" });
  }
};

exports.parseResumeSkills = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || !user.resumeText) {
      return res.status(400).json({ error: 'No resume text found. Please upload your resume first.' });
    }

    const parsed = await parseResumeSkillsAndProjects(user.resumeText);
    
    if (!parsed || (!parsed.skills && !parsed.projects)) {
      return res.status(500).json({ error: 'Failed to parse resume content' });
    }

    const update = {};
    if (parsed.skills && Array.isArray(parsed.skills)) {
      update.skills = Array.from(new Set(parsed.skills.map(s => s.trim()).filter(s => s)));
    }
    if (parsed.projects && Array.isArray(parsed.projects)) {
      update.projects = parsed.projects.slice(0, 10); 
    }
    update.resumeParsedAt = new Date();

    const updatedUser = await User.findByIdAndUpdate(
      req.userId, 
      update, 
      { new: true }
    ).select('-passwordHash');

    res.json({ 
      user: updatedUser, 
      parsed,
      message: 'Resume parsed successfully'
    });
  } catch (err) {
    console.error('Error parsing resume:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.generateQuestionsFromResume = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if ((!user.skills || user.skills.length === 0) && 
        (!user.projects || user.projects.length === 0)) {
      return res.status(400).json({ 
        error: 'No skills or projects found. Please parse your resume first.' 
      });
    }

    const questions = await generateResumeQuizQuestions(
      user.skills || [], 
      user.projects || []
    );

    if (!questions || questions.length === 0) {
      return res.status(500).json({ error: 'Failed to generate questions' });
    }

    res.json({ 
      questions,
      count: questions.length,
      skills: user.skills,
      projects: user.projects
    });
  } catch (err) {
    console.error('Error generating resume questions:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.generateQuestionsFromTopics = async (req, res) => {
  try {
    const { topics } = req.body;
    
    if (!Array.isArray(topics) || topics.length === 0) {
      return res.status(400).json({ error: 'Topics array is required' });
    }

    const questions = await generateTopicQuizQuestions(topics);

    if (!questions || questions.length === 0) {
      return res.status(500).json({ error: 'Failed to generate questions' });
    }

    res.json({ 
      questions,
      count: questions.length,
      topics
    });
  } catch (err) {
    console.error('Error generating topic questions:', err);
    res.status(500).json({ error: err.message });
  }
};
