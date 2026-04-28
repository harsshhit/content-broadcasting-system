const ContentModel = require('../models/content.model');
const UserModel = require('../models/user.model');

class SchedulingService {
  /**
   * Determine the currently active content for a given teacher and subject.
   *
   * ALGORITHM:
   * 1. Fetch all approved content for teacher+subject that is within its time window.
   * 2. If none → return null (edge case: no live content).
   * 3. Each content item has a rotation_duration (minutes). Treat them as a
   *    repeating cycle of slots in ascending rotation_order.
   * 4. Calculate the total cycle length = sum of all durations.
   * 5. Take the Unix epoch in milliseconds, divide by 1000 → seconds.
   *    Use (currentSeconds % (totalCycleSeconds)) to find where we are in the cycle.
   * 6. Walk through content items in order, subtracting each duration until we
   *    land in the right slot.
   *
   * This produces a deterministic, stateless rotation: any server instance or
   * restart will return the same active content for the same moment in time.
   */
  static async getActiveContent(teacherId, subject, preloadedTeacher = null) {
    const teacher = preloadedTeacher || await UserModel.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return { activeContent: null, reason: 'teacher_not_found' };
    }

    const liveContent = await ContentModel.findLiveContent(teacherId, subject);

    if (!liveContent || liveContent.length === 0) {
      return { activeContent: null, reason: 'no_live_content' };
    }

    const totalCycleSeconds = liveContent.reduce((sum, item) => {
      return sum + (item.duration || 5) * 60;
    }, 0);

    if (totalCycleSeconds === 0) {
      return { activeContent: null, reason: 'no_schedule_duration' };
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    const positionInCycle = nowSeconds % totalCycleSeconds;

    let elapsed = 0;
    let activeItem = null;
    for (const item of liveContent) {
      const itemDurationSeconds = (item.duration || 5) * 60;
      if (positionInCycle < elapsed + itemDurationSeconds) {
        activeItem = item;
        break;
      }
      elapsed += itemDurationSeconds;
    }

    // Fallback to last item (shouldn't happen due to modulo math, but defensive)
    if (!activeItem) activeItem = liveContent[liveContent.length - 1];

    const slotEnd = elapsed + (activeItem.duration || 5) * 60;
    const secondsRemainingInSlot = slotEnd - positionInCycle;

    return {
      activeContent: {
        id: activeItem.id,
        title: activeItem.title,
        description: activeItem.description,
        subject: activeItem.subject,
        file_url: activeItem.file_url,
        file_type: activeItem.file_type,
        rotation_order: activeItem.rotation_order,
        duration_minutes: activeItem.duration,
        seconds_remaining_in_slot: secondsRemainingInSlot,
        time_window: {
          start: activeItem.start_time,
          end: activeItem.end_time,
        },
      },
      teacher: {
        id: teacher.id,
        name: teacher.name,
      },
      metadata: {
        subject,
        total_items_in_rotation: liveContent.length,
        total_cycle_minutes: Math.round(totalCycleSeconds / 60),
      },
    };
  }

  static async getAllActiveContentForTeacher(teacherId) {
    const teacher = await UserModel.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return null;
    }

    const activeSubjects = await ContentModel.findAllLiveContentForTeacher(teacherId);

    if (activeSubjects.length === 0) {
      return { teacher: { id: teacher.id, name: teacher.name }, subjects: [] };
    }

    const subjectResults = await Promise.all(
      activeSubjects.map(async (subject) => {
        const result = await SchedulingService.getActiveContent(teacherId, subject, teacher);
        return { subject, active: result.activeContent };
      })
    );

    return {
      teacher: { id: teacher.id, name: teacher.name },
      subjects: subjectResults.filter(s => s.active !== null),
    };
  }
}

module.exports = SchedulingService;
