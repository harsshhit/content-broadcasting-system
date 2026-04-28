const SchedulingService = require('../services/scheduling.service');
const { successResponse, errorResponse } = require('../utils/response');

class BroadcastController {
  static async getLiveContent(req, res) {
    try {
      const { teacherId } = req.params;
      const { subject } = req.query;

      if (subject) {
        const result = await SchedulingService.getActiveContent(teacherId, subject.trim());

        if (!result.activeContent) {
          return successResponse(res, {
            message: 'No content available',
            teacher_id: teacherId,
            subject: subject.trim(),
          }, 'No content available');
        }

        return successResponse(res, result, 'Live content fetched successfully');
      }

      const result = await SchedulingService.getAllActiveContentForTeacher(teacherId);

      if (!result) {
        return successResponse(res, {
          message: 'No content available',
          teacher_id: teacherId,
        }, 'No content available');
      }

      if (result.subjects.length === 0) {
        return successResponse(res, {
          message: 'No content available',
          teacher: result.teacher,
        }, 'No content available');
      }

      return successResponse(res, result, 'Live content fetched successfully');
    } catch (err) {
      console.error('Broadcasting error:', err.message);
      return errorResponse(res, 'Failed to fetch live content', 500);
    }
  }
}

module.exports = BroadcastController;
