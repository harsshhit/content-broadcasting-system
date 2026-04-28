const { query } = require('../config/database');

class ContentModel {
  static async create({
    title, description, subject, fileUrl, filePath,
    fileType, fileSize, uploadedBy, startTime, endTime, rotationDuration
  }) {
    const result = await query(
      `INSERT INTO content
        (title, description, subject, file_url, file_path, file_type, file_size,
         uploaded_by, start_time, end_time, rotation_duration, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending')
       RETURNING *`,
      [
        title, description, subject, fileUrl, filePath,
        fileType, fileSize, uploadedBy,
        startTime || null, endTime || null,
        rotationDuration || 5
      ]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await query(
      `SELECT c.*,
              u.name AS uploader_name, u.email AS uploader_email,
              a.name AS approver_name
       FROM content c
       LEFT JOIN users u ON c.uploaded_by = u.id
       LEFT JOIN users a ON c.approved_by = a.id
       WHERE c.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findAll({ status, subject, teacherId, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let idx = 1;

    if (status) { conditions.push(`c.status = $${idx++}`); params.push(status); }
    if (subject) { conditions.push(`LOWER(c.subject) = LOWER($${idx++})`); params.push(subject); }
    if (teacherId) { conditions.push(`c.uploaded_by = $${idx++}`); params.push(teacherId); }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query(
      `SELECT COUNT(*) FROM content c ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const dataResult = await query(
      `SELECT c.*,
              u.name AS uploader_name, u.email AS uploader_email,
              a.name AS approver_name
       FROM content c
       LEFT JOIN users u ON c.uploaded_by = u.id
       LEFT JOIN users a ON c.approved_by = a.id
       ${where}
       ORDER BY c.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, limit, offset]
    );

    return { rows: dataResult.rows, total };
  }

  static async findByTeacher(teacherId, { status, subject, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    const conditions = [`c.uploaded_by = $1`];
    const params = [teacherId];
    let idx = 2;

    if (status) { conditions.push(`c.status = $${idx++}`); params.push(status); }
    if (subject) { conditions.push(`LOWER(c.subject) = LOWER($${idx++})`); params.push(subject); }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query(
      `SELECT COUNT(*) FROM content c ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const dataResult = await query(
      `SELECT c.*,
              a.name AS approver_name
       FROM content c
       LEFT JOIN users a ON c.approved_by = a.id
       ${where}
       ORDER BY c.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, limit, offset]
    );

    return { rows: dataResult.rows, total };
  }

  static async updateStatus(id, { status, rejectionReason, approvedBy }) {
    const result = await query(
      `UPDATE content
       SET status = $1,
           rejection_reason = $2,
           approved_by = $3,
           approved_at = CASE WHEN $1::text = 'approved' THEN NOW() ELSE NULL END,
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, rejectionReason || null, approvedBy || null, id]
    );
    return result.rows[0] || null;
  }

  static async findLiveContent(teacherId, subject) {
    const now = new Date().toISOString();
    const result = await query(
      `SELECT c.*,
              cs.rotation_order,
              cs.duration,
              cs.id AS schedule_id,
              sl.id AS slot_id
       FROM content c
       JOIN content_schedule cs ON cs.content_id = c.id
       JOIN content_slots sl ON sl.id = cs.slot_id
       WHERE c.uploaded_by = $1
         AND LOWER(c.subject) = LOWER($2)
         AND c.status = 'approved'
         AND c.start_time IS NOT NULL
         AND c.end_time IS NOT NULL
         AND c.start_time <= $3
         AND c.end_time > $3
       ORDER BY cs.rotation_order ASC`,
      [teacherId, subject, now]
    );
    return result.rows;
  }

  static async findAllLiveContentForTeacher(teacherId) {
    const now = new Date().toISOString();
    const result = await query(
      `SELECT DISTINCT c.subject
       FROM content c
       WHERE c.uploaded_by = $1
         AND c.status = 'approved'
         AND c.start_time IS NOT NULL
         AND c.end_time IS NOT NULL
         AND c.start_time <= $2
         AND c.end_time > $2`,
      [teacherId, now]
    );
    return result.rows.map(r => r.subject);
  }

  static async delete(id) {
    const result = await query('DELETE FROM content WHERE id = $1 RETURNING *', [id]);
    return result.rows[0] || null;
  }
}

module.exports = ContentModel;
