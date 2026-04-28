const express = require('express');
const router = express.Router();
const UserController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { teacherIdRule, validate } = require('../middlewares/validation.middleware');

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management
 */

/**
 * @swagger
 * /users/teachers:
 *   get:
 *     summary: List all teachers (principal only)
 *     tags: [Users]
 *     responses:
 *       200: { description: List of teachers }
 */
router.get('/teachers', authenticate, authorize('principal'), UserController.listTeachers);

/**
 * @swagger
 * /users/teachers/{teacherId}/slots:
 *   get:
 *     summary: Get scheduling slots for a teacher
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: teacherId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: List of content slots }
 */
router.get(
  '/teachers/:teacherId/slots',
  authenticate,
  authorize('principal'),
  teacherIdRule,
  validate,
  UserController.getTeacherSlots
);

module.exports = router;
