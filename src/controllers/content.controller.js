const ContentService = require('../services/content.service');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');

class ContentController {
  static async upload(req, res) {
    try {
      const content = await ContentService.uploadContent(req.user.id, req.body, req.file);
      return successResponse(res, content, 'Content uploaded successfully and is pending approval', 201);
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }

  static async getMyContent(req, res) {
    try {
      const { status, subject, page = 1, limit = 20 } = req.query;
      const result = await ContentService.getTeacherContent(req.user.id, {
        status, subject,
        page: parseInt(page),
        limit: parseInt(limit),
      });
      return paginatedResponse(res, result.rows, result.total, page, limit);
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }

  static async getAllContent(req, res) {
    try {
      const { status, subject, teacherId, page = 1, limit = 20 } = req.query;
      const result = await ContentService.getAllContent({
        status, subject,
        teacherId,
        page: parseInt(page),
        limit: parseInt(limit),
      });
      return paginatedResponse(res, result.rows, result.total, page, limit);
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }

  static async getById(req, res) {
    try {
      const content = await ContentService.getContentById(req.params.contentId, req.user);
      return successResponse(res, content);
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }

  static async processApproval(req, res) {
    try {
      const { action, rejection_reason } = req.body;
      const updated = await ContentService.processApproval(
        req.params.contentId,
        req.user.id,
        action,
        rejection_reason
      );
      const msg = action === 'approve' ? 'Content approved successfully' : 'Content rejected';
      return successResponse(res, updated, msg);
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }

  static async deleteContent(req, res) {
    try {
      await ContentService.deleteContent(req.params.contentId, req.user.id);
      return successResponse(res, null, 'Content deleted successfully');
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }
}

module.exports = ContentController;
