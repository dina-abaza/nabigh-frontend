import type { UserRole } from '@/context/AuthContext';
import type { AppNotification } from '@/lib/types';

// One mapping from notification type -> destination, kept in one place so
// a new backend notification type only needs a new case here.
export function getNotificationHref(notification: AppNotification, role: UserRole): string {
  const { type, data } = notification;

  switch (type) {
    case 'teacher_application.submitted':
      return '/admin/applications';
    case 'teacher_application.approved':
    case 'teacher_application.rejected':
      return '/profile';
    case 'course.submitted':
      return '/admin/courses';
    case 'course.published':
    case 'course.rejected':
      return data?.courseId ? `/teacher/courses/${data.courseId}` : '/teacher/courses';
    case 'payment.paid':
    case 'payment.failed':
    case 'payment.refunded':
      if (role === 'admin') return '/admin/payments';
      if (role === 'teacher') return '/teacher/settlements';
      return '/payments';
    case 'user.registered':
      return '/admin/users';
    default:
      return '/profile';
  }
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
];

const relativeFormatter = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });

export function formatRelativeTime(isoDate: string): string {
  const seconds = (Date.parse(isoDate) - Date.now()) / 1000;
  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= unitSeconds) {
      return relativeFormatter.format(Math.round(seconds / unitSeconds), unit);
    }
  }
  return relativeFormatter.format(Math.round(seconds), 'second');
}
