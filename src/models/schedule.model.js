const { query } = require('../config/database');

class ScheduleModel {
  static async getOrCreateSlot(teacherId, subject) {
    const normalizedSubject = subject.toLowerCase().trim();

    const existing = await query(
      'SELECT * FROM content_slots WHERE teacher_id = $1 AND LOWER(subject) = $2',
      [teacherId, normalizedSubject]
    );

    if (existing.rows.length > 0) return existing.rows[0];

    // Always store subject in lowercase to ensure consistent slot identity
    // regardless of caller casing ("Maths" == "maths" == "MATHS")
    const result = await query(
      'INSERT INTO content_slots (teacher_id, subject) VALUES ($1, LOWER($2)) RETURNING *',
      [teacherId, subject]
    );
    return result.rows[0];
  }

  static async upsertContentSchedule(contentId, slotId, rotationDuration) {
    const orderResult = await query(
      'SELECT COALESCE(MAX(rotation_order), -1) + 1 AS next_order FROM content_schedule WHERE slot_id = $1',
      [slotId]
    );
    const nextOrder = orderResult.rows[0].next_order;

    const result = await query(
      `INSERT INTO content_schedule (content_id, slot_id, rotation_order, duration)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (content_id, slot_id)
       DO UPDATE SET duration = EXCLUDED.duration
       RETURNING *`,
      [contentId, slotId, nextOrder, rotationDuration || 5]
    );
    return result.rows[0];
  }

  static async removeContentSchedule(contentId) {
    await query('DELETE FROM content_schedule WHERE content_id = $1', [contentId]);
  }

  static async getSlotsForTeacher(teacherId) {
    const result = await query(
      `SELECT cs.*, COUNT(c.id) AS content_count
       FROM content_slots cs
       LEFT JOIN content_schedule sch ON sch.slot_id = cs.id
       LEFT JOIN content c ON c.id = sch.content_id
       WHERE cs.teacher_id = $1
       GROUP BY cs.id
       ORDER BY cs.created_at DESC`,
      [teacherId]
    );
    return result.rows;
  }

  static async getSlotContent(slotId) {
    const result = await query(
      `SELECT sch.*, c.title, c.subject, c.status, c.start_time, c.end_time
       FROM content_schedule sch
       JOIN content c ON c.id = sch.content_id
       WHERE sch.slot_id = $1
       ORDER BY sch.rotation_order ASC`,
      [slotId]
    );
    return result.rows;
  }
}

module.exports = ScheduleModel;
