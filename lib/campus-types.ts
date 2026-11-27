export type UserRole = 'student' | 'faculty' | 'staff';

export type DepartmentName =
  | 'Computer Science'
  | 'Robotics & Mechatronics'
  | 'Electrical Engineering'
  | 'Civil & Systems'
  | 'Campus Operations';

export interface CampusUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: DepartmentName;
  campusId: string;
  semester?: number;
  title?: string;
  passwordHash: string;
  createdAt: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department: DepartmentName;
  credits: number;
  semester: number;
  facultyId: string;
  facultyName: string;
  enrolledStudentIds: string[];
  room: string;
}

export type AttendanceStatus = 'present' | 'late' | 'absent';

export interface AttendanceRecord {
  studentId: string;
  studentName: string;
  campusId: string;
  status: AttendanceStatus;
  method: 'code' | 'manual';
  submittedCode?: string;
  markedAt: string;
}

export interface AttendanceSession {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  department: DepartmentName;
  facultyId: string;
  facultyName: string;
  sessionDate: string; // YYYY-MM-DD
  startTime: string;
  activeCode: string;
  codeRotatedAt: number; // epoch ms
  rotationIntervalSec: number;
  status: 'open' | 'closed';
  records: Record<string, AttendanceRecord>;
}

export type EventCategory = 'Symposium' | 'Hackathon' | 'Workshop' | 'Academic' | 'Seminar';

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  department: DepartmentName;
  location: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  capacity: number;
  rsvpUserIds: string[];
  organizerName: string;
  featured?: boolean;
}

export type AnnouncementPriority = 'normal' | 'academic' | 'urgent';

export interface CampusAnnouncement {
  id: string;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  department: DepartmentName | 'All Departments';
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  isPublic: boolean;
  createdAt: string; // ISO string
}

export type ResourceCategory = 'Lab' | 'Hall' | 'Equipment' | 'Compute';
export type ResourceStatus = 'Available' | 'In Use' | 'Maintenance';
export type BookingStatus = 'pending' | 'approved' | 'declined' | 'completed';

export interface ResourceBooking {
  id: string;
  resourceId: string;
  resourceName: string;
  requesterId: string;
  requesterName: string;
  requesterRole: UserRole;
  department: DepartmentName;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  purpose: string;
  status: BookingStatus;
  createdAt: string;
}

export interface DepartmentResource {
  id: string;
  name: string;
  code: string;
  category: ResourceCategory;
  department: DepartmentName;
  location: string;
  capacity: number;
  status: ResourceStatus;
  specs: string;
  custodianName: string;
}

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';

export interface ScheduleSlot {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  department: DepartmentName;
  semester: number;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  room: string;
  instructorName: string;
  type: 'Lecture' | 'Lab' | 'Tutorial';
}

export interface CampusDatabase {
  users: CampusUser[];
  courses: Course[];
  attendanceSessions: AttendanceSession[];
  events: CampusEvent[];
  announcements: CampusAnnouncement[];
  resources: DepartmentResource[];
  bookings: ResourceBooking[];
  schedules: ScheduleSlot[];
  readAnnouncementsByUser: Record<string, string[]>;
}
