const Question = require('../models/Question');

exports.uploadCompanyQuestions = async (req, res) => {
  try {
    const { company, questions } = req.body;
    if (!company) return res.status(400).json({ error: 'company is required' });
    if (!Array.isArray(questions)) return res.status(400).json({ error: 'questions must be an array' });

    const saved = [];
    for (const q of questions) {
      const newQ = new Question({ ...q, company });
      await newQ.save();
      saved.push(newQ);
    }

    res.json({ success: true, count: saved.length });
  } catch (err) {
    console.error('uploadCompanyQuestions error', err);
    res.status(500).json({ error: err.message });
  }
};


