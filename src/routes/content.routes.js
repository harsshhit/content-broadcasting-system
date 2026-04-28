const express = require('express');
const router = express.Router();
const ContentController = require('../controllers/content.controller');
const BroadcastController = require('../controllers/broadcast.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');
const { publicApiLimiter } = require('../middlewares/rateLimiter.middleware');
const {
  uploadContentRules, approvalRules, contentIdRule,
  teacherIdRule, paginationRules, validate,
} = require('../middlewares/validation.middleware');

/**
 * @swagger
 * tags:
 *   name: Content
 *   description: Content management
 */

/**
 * @swagger
 * /content/live/{teacherId}:
 *   get:
 *     summary: Public endpoint - Get currently live/active content for a teacher
 *     tags: [Content]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: teacherId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: subject
 *         schema: { type: string }
 *         description: Filter by subject (e.g., maths, science)
 *     responses:
 *       200: { description: Currently active content or "No content available" }
 */
router.get(
  '/live/:teacherId',
  publicApiLimiter,
  teacherIdRule,
  validate,
  BroadcastController.getLiveContent
);

/**
 * @swagger
 * /content/upload:
 *   post:
 *     summary: Teacher uploads content (image file + metadata)
 *     tags: [Content]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [title, subject, file]
 *             properties:
 *               title: { type: string }
 *               subject: { type: string }
 *               description: { type: string }
 *               file: { type: string, format: binary }
 *               start_time: { type: string, format: date-time }
 *               end_time: { type: string, format: date-time }
 *               rotation_duration: { type: integer, description: "Minutes per rotation slot" }
 *     responses:
 *       201: { description: Content uploaded, pending approval }
 *       400: { description: Validation error }
 */
router.post(
  '/upload',
  authenticate,
  authorize('teacher'),
  uploadSingle('file'),
  uploadContentRules,
  validate,
  ContentController.upload
);

/**
 * @swagger
 * /content/my:
 *   get:
 *     summary: Teacher views their own uploaded content
 *     tags: [Content]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, approved, rejected] }
 *       - in: query
 *         name: subject
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Paginated list of teacher's content }
 */
router.get(
  '/my',
  authenticate,
  authorize('teacher'),
  paginationRules,
  validate,
  ContentController.getMyContent
);

/**
 * @swagger
 * /content/all:
 *   get:
 *     summary: Principal views all uploaded content with filters
 *     tags: [Content]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, approved, rejected] }
 *       - in: query
 *         name: subject
 *         schema: { type: string }
 *       - in: query
 *         name: teacherId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Paginated list of all content }
 */
router.get(
  '/all',
  authenticate,
  authorize('principal'),
  paginationRules,
  validate,
  ContentController.getAllContent
);

/**
 * @swagger
 * /content/{contentId}:
 *   get:
 *     summary: Get a single content item by ID
 *     tags: [Content]
 *     parameters:
 *       - in: path
 *         name: contentId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Content item }
 *       404: { description: Not found }
 */
router.get(
  '/:contentId',
  authenticate,
  contentIdRule,
  validate,
  ContentController.getById
);

/**
 * @swagger
 * /content/{contentId}/approve:
 *   patch:
 *     summary: Principal approves or rejects content
 *     tags: [Content]
 *     parameters:
 *       - in: path
 *         name: contentId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action: { type: string, enum: [approve, reject] }
 *               rejection_reason: { type: string, description: "Required if action=reject" }
 *     responses:
 *       200: { description: Content status updated }
 *       400: { description: Already processed or validation error }
 */
router.patch(
  '/:contentId/approve',
  authenticate,
  authorize('principal'),
  approvalRules,
  validate,
  ContentController.processApproval
);

/**
 * @swagger
 * /content/{contentId}:
 *   delete:
 *     summary: Teacher deletes their pending content
 *     tags: [Content]
 *     parameters:
 *       - in: path
 *         name: contentId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Content deleted }
 *       403: { description: Access denied }
 *       400: { description: Cannot delete approved content }
 */
router.delete(
  '/:contentId',
  authenticate,
  authorize('teacher'),
  contentIdRule,
  validate,
  ContentController.deleteContent
);

module.exports = router;
