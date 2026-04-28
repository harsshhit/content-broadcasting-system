const UserModel = require('../models/user.model');
const ScheduleModel = require('../models/schedule.model');
const { successResponse, errorResponse } = require('../utils/response');

class UserController {
  static async listTeachers(req, res) {
    try {
      const teachers = await UserModel.findAllByRole('teacher');
      return successResponse(res, teachers, 'Teachers fetched');
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  static async getTeacherSlots(req, res) {
    try {
      const slots = await ScheduleModel.getSlotsForTeacher(req.params.teacherId);
      return successResponse(res, slots, 'Slots fetched');
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }
}

module.exports = UserController;
