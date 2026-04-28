const path = require('path');
const ContentModel = require('../models/content.model');
const ScheduleModel = require('../models/schedule.model');
const { deleteFile, UPLOAD_DIR } = require('../middlewares/upload.middleware');

class ContentService {
  static async uploadContent(teacherId, body, file) {
    if (!file) {
      const err = new Error('File is required.');
      err.statusCode = 400;
      throw err;
    }

    const { title, description, subject, start_time, end_time, rotation_duration } = body;

    // Build accessible URL path
    const relativePath = path.relative(process.cwd(), file.path);
    const fileUrl = `/${relativePath.replace(/\\/g, '/')}`;

    // Create content record
    const content = await ContentModel.create({
      title: title.trim(),
      description: description?.trim() || null,
      subject: subject.trim(),
      fileUrl,
      filePath: file.path,
      fileType: file.mimetype,
      fileSize: file.size,
      uploadedBy: teacherId,
      startTime: start_time || null,
      endTime: end_time || null,
      rotationDuration: rotation_duration ? parseInt(rotation_duration) : 5,
    });

    const slot = await ScheduleModel.getOrCreateSlot(teacherId, subject.trim());
    await ScheduleModel.upsertContentSchedule(content.id, slot.id, content.rotation_duration);

    return content;
  }

  static async getTeacherContent(teacherId, filters) {
    return ContentModel.findByTeacher(teacherId, filters);
  }

  static async getContentById(contentId, user) {
    const content = await ContentModel.findById(contentId);
    if (!content) {
      const err = new Error('Content not found.');
      err.statusCode = 404;
      throw err;
    }

    if (user.role === 'teacher' && content.uploaded_by !== user.id) {
      const err = new Error('Access denied. You can only view your own content.');
      err.statusCode = 403;
      throw err;
    }

    return content;
  }

  static async getAllContent(filters) {
    return ContentModel.findAll(filters);
  }

  static async processApproval(contentId, principalId, action, rejectionReason) {
    const content = await ContentModel.findById(contentId);
    if (!content) {
      const err = new Error('Content not found.');
      err.statusCode = 404;
      throw err;
    }

    if (content.status !== 'pending') {
      const err = new Error(`Content is already ${content.status}. Only pending content can be reviewed.`);
      err.statusCode = 400;
      throw err;
    }

    const status = action === 'approve' ? 'approved' : 'rejected';
    const updated = await ContentModel.updateStatus(contentId, {
      status,
      rejectionReason: action === 'reject' ? rejectionReason : null,
      approvedBy: action === 'approve' ? principalId : null,
    });

    return updated;
  }

  static async deleteContent(contentId, teacherId) {
    const content = await ContentModel.findById(contentId);
    if (!content) {
      const err = new Error('Content not found.');
      err.statusCode = 404;
      throw err;
    }
    if (content.uploaded_by !== teacherId) {
      const err = new Error('Access denied.');
      err.statusCode = 403;
      throw err;
    }
    if (content.status === 'approved') {
      const err = new Error('Cannot delete approved content. Contact principal.');
      err.statusCode = 400;
      throw err;
    }

    await ScheduleModel.removeContentSchedule(contentId);
    deleteFile(content.file_path);
    return ContentModel.delete(contentId);
  }
}

module.exports = ContentService;
