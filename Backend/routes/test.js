const express = require('express');
const router = express.Router();
const testController = require('../controllers/testController');
const authMiddleware = require('../middleware/authMiddleware');

// Start a new test
router.post('/start', authMiddleware, testController.startTest);

// Submit test answers
router.post('/:id/submit', authMiddleware, testController.submitTest);

// Get test details
router.get('/:id', authMiddleware, testController.getTest);

// Get user's test history
router.get('/user/history', authMiddleware, testController.getUserTests);

// Save progress
router.patch('/:id/progress', authMiddleware, testController.saveProgress);

module.exports = router;
