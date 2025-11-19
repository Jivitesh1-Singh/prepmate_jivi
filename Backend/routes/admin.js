const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/company-questions', authMiddleware, adminController.uploadCompanyQuestions);

module.exports = router;


