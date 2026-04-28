const { body, param, query, validationResult } = require('express-validator');
const { errorResponse } = require('../utils/response');

/**
 * Run validation and return errors if any
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 'Validation failed', 400, errors.array());
  }
  next();
};

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 255 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role')
    .isIn(['principal', 'teacher'])
    .withMessage('Role must be principal or teacher'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const uploadContentRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 500 }),
  body('subject').trim().notEmpty().withMessage('Subject is required').isLength({ max: 100 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('start_time')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('start_time must be a valid ISO 8601 datetime'),
  body('end_time')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('end_time must be a valid ISO 8601 datetime')
    .custom((value, { req }) => {
      if (value && req.body.start_time) {
        if (new Date(value) <= new Date(req.body.start_time)) {
          throw new Error('end_time must be after start_time');
        }
      }
      return true;
    }),
  body('rotation_duration')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1, max: 1440 })
    .withMessage('rotation_duration must be between 1 and 1440 minutes'),
];

const approvalRules = [
  param('contentId').isUUID().withMessage('Invalid content ID'),
  body('action').isIn(['approve', 'reject']).withMessage('Action must be approve or reject'),
  body('rejection_reason').custom((value, { req }) => {
    if (req.body.action === 'reject' && !value?.trim()) {
      throw new Error('Rejection reason is required when rejecting content');
    }
    return true;
  }),
];

const contentIdRule = [
  param('contentId').isUUID().withMessage('Invalid content ID'),
];

const teacherIdRule = [
  param('teacherId').isUUID().withMessage('Invalid teacher ID'),
];

const paginationRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('subject').optional().trim().isLength({ max: 100 }),
  query('status').optional().isIn(['pending', 'approved', 'rejected']),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  uploadContentRules,
  approvalRules,
  contentIdRule,
  teacherIdRule,
  paginationRules,
};
