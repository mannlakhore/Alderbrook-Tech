'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AnnouncementPriority,
  AttendanceSession,
  AttendanceStatus,
  BookingStatus,
  CampusAnnouncement,
  CampusDatabase,
  CampusEvent,
  CampusUser,
  DayOfWeek,
  DepartmentName,
  DepartmentResource,
  EventCategory,
  ResourceCategory,
  ResourceStatus,
  ScheduleSlot,
  UserRole,
} from './campus-types';
import {
  createInitialCampusDatabase,
  generateSessionCode,
  hashPassword,
} from './campus-seed';

const DB_STORAGE_KEY = 'ait_campus_db_v1';
const SESSION_STORAGE_KEY = 'ait_campus_session_v1';
const CHANNEL_NAME = 'ait_campus_realtime_v1';

export interface ToastNotice {
  id: string;
  title: string;
  subtitle: string;
  priority: AnnouncementPriority | 'success' | 'error';
  announcementId?: string;
}

export interface StudentCourseAttendance {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  attended: number;
  total: number;
  percentage: number;
  atRisk: boolean;
}

interface CampusContextValue {
  db: CampusDatabase | null;
  isReady: boolean;
  currentUser: CampusUser | null;
  effectiveRole: UserRole;
  previewAsStudent: boolean;
  setPreviewAsStudent: (value: boolean) => void;
  unreadAnnouncementsCount: number;
  liveToasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;

  // Auth
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department: DepartmentName;
  }) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => void;

  // Attendance
  startAttendanceSession: (courseId: string) => AttendanceSession | null;
  rotateSessionCode: (sessionId: string) => void;
  closeAttendanceSession: (sessionId: string) => void;
  submitStudentCheckIn: (
    rawCode: string
  ) => { ok: boolean; message: string; session?: AttendanceSession };
  markManualAttendance: (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus
  ) => void;
  getStudentAttendanceSummary: (studentId: string) => {
    courses: StudentCourseAttendance[];
    overallAttended: number;
    overallTotal: number;
    overallPercentage: number;
    atRisk: boolean;
  };

  // Events
  createEvent: (input: {
    title: string;
    description: string;
    category: EventCategory;
    department: DepartmentName;
    location: string;
    date: string;
    startTime: string;
    endTime: string;
    capacity: number;
  }) => { ok: boolean; error?: string };
  toggleEventRsvp: (eventId: string) => { ok: boolean; message: string };
  deleteEvent: (eventId: string) => void;

  // Announcements
  publishAnnouncement: (input: {
    title: string;
    body: string;
    priority: AnnouncementPriority;
    department: DepartmentName | 'All Departments';
    isPublic: boolean;
  }) => { ok: boolean; error?: string };
  markAnnouncementRead: (announcementId: string) => void;
  markAllAnnouncementsRead: () => void;

  // Resources & Bookings
  createResource: (input: {
    name: string;
    code: string;
    category: ResourceCategory;
    department: DepartmentName;
    location: string;
    capacity: number;
    specs: string;
  }) => { ok: boolean; error?: string };
  updateResourceStatus: (resourceId: string, status: ResourceStatus) => void;
  createBooking: (input: {
    resourceId: string;
    date: string;
    startTime: string;
    endTime: string;
    purpose: string;
  }) => { ok: boolean; error?: string };
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;

  // Academic Schedules
  addScheduleSlot: (input: {
    courseId: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    room: string;
    type: 'Lecture' | 'Lab' | 'Tutorial';
  }) => { ok: boolean; error?: string; conflict?: ScheduleSlot };
  deleteScheduleSlot: (slotId: string) => void;

  // Directory / RBAC
  updateUserRole: (userId: string, role: UserRole) => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function CampusProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<CampusDatabase | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [previewAsStudent, setPreviewAsStudent] = useState(false);
  const [liveToasts, setLiveToasts] = useState<ToastNotice[]>([]);
  const [isReady, setIsReady] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const pushToast = useCallback((toast: Omit<ToastNotice, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setLiveToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setLiveToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setLiveToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const persistDb = useCallback(
    (nextDb: CampusDatabase, broadcastEvent?: { type: string; payload?: CampusAnnouncement }) => {
      try {
        localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(nextDb));
      } catch {
        // Ignore storage quota errors in restricted frames
      }
      if (channelRef.current) {
        channelRef.current.postMessage({
          type: broadcastEvent?.type ?? 'DB_UPDATED',
          db: nextDb,
          payload: broadcastEvent?.payload,
        });
      }
    },
    []
  );

  // Initialize DB & BroadcastChannel
  useEffect(() => {
    let active = true;
    async function init() {
      let loadedDb: CampusDatabase | null = null;
      try {
        const raw = localStorage.getItem(DB_STORAGE_KEY);
        if (raw) {
          loadedDb = JSON.parse(raw) as CampusDatabase;
        }
      } catch {
        loadedDb = null;
      }

      if (!loadedDb) {
        loadedDb = await createInitialCampusDatabase();
        try {
          localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(loadedDb));
        } catch {
          // Ignore storage restrictions
        }
      }

      let savedUid: string | null = null;
      try {
        savedUid = localStorage.getItem(SESSION_STORAGE_KEY);
      } catch {
        savedUid = null;
      }

      if (!active) return;
      setDb(loadedDb);
      if (savedUid && loadedDb.users.some((u) => u.id === savedUid)) {
        setCurrentUserId(savedUid);
      }
      setIsReady(true);
    }

    init();

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        if (!event.data?.db) return;
        setDb(event.data.db as CampusDatabase);
        if (event.data.type === 'ANNOUNCEMENT_PUBLISHED' && event.data.payload) {
          const ann = event.data.payload as CampusAnnouncement;
          pushToast({
            title: ann.title,
            subtitle: `${ann.department} · ${ann.authorName}`,
            priority: ann.priority,
            announcementId: ann.id,
          });
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === DB_STORAGE_KEY && e.newValue) {
        try {
          setDb(JSON.parse(e.newValue) as CampusDatabase);
        } catch {
          // ignore malformed sync
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      active = false;
      window.removeEventListener('storage', onStorage);
      channelRef.current?.close();
    };
  }, [pushToast]);

  const currentUser = useMemo(() => {
    if (!db || !currentUserId) return null;
    return db.users.find((u) => u.id === currentUserId) ?? null;
  }, [db, currentUserId]);

  const effectiveRole: UserRole = useMemo(() => {
    if (!currentUser) return 'student';
    if (previewAsStudent && (currentUser.role === 'faculty' || currentUser.role === 'staff')) {
      return 'student';
    }
    return currentUser.role;
  }, [currentUser, previewAsStudent]);

  const unreadAnnouncementsCount = useMemo(() => {
    if (!db || !currentUser) return 0;
    const readIds = new Set(db.readAnnouncementsByUser[currentUser.id] ?? []);
    return db.announcements.filter((a) => !readIds.has(a.id)).length;
  }, [db, currentUser]);

  const updateDb = useCallback(
    (
      updater: (prev: CampusDatabase) => CampusDatabase,
      broadcastEvent?: { type: string; payload?: CampusAnnouncement }
    ) => {
      setDb((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        persistDb(next, broadcastEvent);
        return next;
      });
    },
    [persistDb]
  );

  // Auth handlers
  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!db) return { ok: false, error: 'Campus store is initializing.' };
      const normalized = email.trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'No campus account found for that email address.' };
      }
      const hashed = await hashPassword(password);
      if (hashed !== user.passwordHash) {
        return { ok: false, error: 'Incorrect password. Please verify your credentials.' };
      }
      setCurrentUserId(user.id);
      setPreviewAsStudent(false);
      try {
        localStorage.setItem(SESSION_STORAGE_KEY, user.id);
      } catch {
        // ignore
      }
      return { ok: true };
    },
    [db]
  );

  const registerAccount = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      department: DepartmentName;
    }) => {
      if (!db) return { ok: false, error: 'Campus store is initializing.' };
      const normalized = input.email.trim().toLowerCase();
      if (!input.name.trim() || input.name.trim().length < 2) {
        return { ok: false, error: 'Please enter your full name.' };
      }
      if (!normalized.includes('@')) {
        return { ok: false, error: 'Please enter a valid campus email address.' };
      }
      if (input.password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const passwordHash = await hashPassword(input.password);
      const id = `usr-${input.role}-${Date.now()}`;
      const prefix = input.role === 'student' ? 'AIT-2026' : input.role === 'faculty' ? 'FAC' : 'STF';
      const num = Math.floor(1000 + Math.random() * 9000);
      const newUser: CampusUser = {
        id,
        name: input.name.trim(),
        email: normalized,
        role: input.role,
        department: input.department,
        campusId: `${prefix}-${num}`,
        semester: input.role === 'student' ? 5 : undefined,
        title:
          input.role === 'faculty'
            ? `Faculty Member, ${input.department}`
            : input.role === 'staff'
            ? `Coordinator, ${input.department}`
            : undefined,
        passwordHash,
        createdAt: new Date().toISOString(),
      };

      updateDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        courses:
          input.role === 'student'
            ? prev.courses.map((c) =>
                c.department === input.department || c.code === 'CS-301'
                  ? { ...c, enrolledStudentIds: [...c.enrolledStudentIds, newUser.id] }
                  : c
              )
            : prev.courses,
      }));

      setCurrentUserId(newUser.id);
      setPreviewAsStudent(false);
      try {
        localStorage.setItem(SESSION_STORAGE_KEY, newUser.id);
      } catch {
        // ignore
      }
      return { ok: true };
    },
    [db, updateDb]
  );

  const signOut = useCallback(() => {
    setCurrentUserId(null);
    setPreviewAsStudent(false);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Attendance Actions
  const startAttendanceSession = useCallback(
    (courseId: string): AttendanceSession | null => {
      if (!db || !currentUser) return null;
      const course = db.courses.find((c) => c.id === courseId);
      if (!course) return null;

      const now = new Date();
      const sessionDate = now.toISOString().slice(0, 10);
      const startTime = now.toTimeString().slice(0, 5);
      const session: AttendanceSession = {
        id: `sess-${course.code.toLowerCase()}-${Date.now()}`,
        courseId: course.id,
        courseCode: course.code,
        courseTitle: course.title,
        department: course.department,
        facultyId: currentUser.id,
        facultyName: currentUser.name,
        sessionDate,
        startTime,
        activeCode: generateSessionCode(),
        codeRotatedAt: Date.now(),
        rotationIntervalSec: 60,
        status: 'open',
        records: {},
      };

      updateDb((prev) => ({
        ...prev,
        attendanceSessions: [session, ...prev.attendanceSessions],
      }));

      pushToast({
        title: `Attendance session opened for ${course.code}`,
        subtitle: `Active code: ${session.activeCode} · Rotates every 60s`,
        priority: 'success',
      });

      return session;
    },
    [db, currentUser, updateDb, pushToast]
  );

  const rotateSessionCode = useCallback(
    (sessionId: string) => {
      updateDb((prev) => ({
        ...prev,
        attendanceSessions: prev.attendanceSessions.map((s) =>
          s.id === sessionId && s.status === 'open'
            ? { ...s, activeCode: generateSessionCode(), codeRotatedAt: Date.now() }
            : s
        ),
      }));
    },
    [updateDb]
  );

  const closeAttendanceSession = useCallback(
    (sessionId: string) => {
      updateDb((prev) => {
        const target = prev.attendanceSessions.find((s) => s.id === sessionId);
        if (!target) return prev;
        const course = prev.courses.find((c) => c.id === target.courseId);
        const enrolledIds = course?.enrolledStudentIds ?? [];
        const finalizedRecords = { ...target.records };
        const nowIso = new Date().toISOString();

        for (const sid of enrolledIds) {
          if (!finalizedRecords[sid]) {
            const stu = prev.users.find((u) => u.id === sid);
            if (stu) {
              finalizedRecords[sid] = {
                studentId: stu.id,
                studentName: stu.name,
                campusId: stu.campusId,
                status: 'absent',
                method: 'manual',
                markedAt: nowIso,
              };
            }
          }
        }

        return {
          ...prev,
          attendanceSessions: prev.attendanceSessions.map((s) =>
            s.id === sessionId
              ? { ...s, status: 'closed', records: finalizedRecords }
              : s
          ),
        };
      });

      pushToast({
        title: 'Attendance session closed',
        subtitle: 'Unchecked students were automatically recorded as absent.',
        priority: 'normal',
      });
    },
    [updateDb, pushToast]
  );

  const submitStudentCheckIn = useCallback(
    (rawCode: string) => {
      if (!db || !currentUser) {
        return { ok: false, message: 'Please sign in to submit attendance.' };
      }
      const code = rawCode.trim().toUpperCase();
      if (code.length !== 6) {
        return { ok: false, message: 'Enter the 6-character session code displayed by your instructor.' };
      }

      const openSession = db.attendanceSessions.find(
        (s) => s.status === 'open' && s.activeCode === code
      );
      if (!openSession) {
        return {
          ok: false,
          message: 'Invalid or expired session code. Check the live board for the current rotating code.',
        };
      }

      // If previewing as student using faculty/staff account, check in under demo student Arjun Mehta so roster shows realistic student record
      const targetStudent =
        previewAsStudent && currentUser.role !== 'student'
          ? db.users.find((u) => u.id === 'usr-student-1') ?? currentUser
          : currentUser;

      const existingRecord = openSession.records[targetStudent.id];
      if (existingRecord && existingRecord.status === 'present') {
        return {
          ok: true,
          message: `You are already checked in for ${openSession.courseCode} (${openSession.courseTitle}).`,
          session: openSession,
        };
      }

      const markedAt = new Date().toISOString();
      updateDb((prev) => ({
        ...prev,
        attendanceSessions: prev.attendanceSessions.map((s) =>
          s.id === openSession.id
            ? {
                ...s,
                records: {
                  ...s.records,
                  [targetStudent.id]: {
                    studentId: targetStudent.id,
                    studentName: targetStudent.name,
                    campusId: targetStudent.campusId,
                    status: 'present',
                    method: 'code',
                    submittedCode: code,
                    markedAt,
                  },
                },
              }
            : s
        ),
      }));

      pushToast({
        title: `Checked in to ${openSession.courseCode}`,
        subtitle: `Verified via rotating code ${code} at ${new Date(markedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
        priority: 'success',
      });

      return {
        ok: true,
        message: `Attendance verified for ${openSession.courseCode} — ${openSession.courseTitle}.`,
        session: openSession,
      };
    },
    [db, currentUser, previewAsStudent, updateDb, pushToast]
  );

  const markManualAttendance = useCallback(
    (sessionId: string, studentId: string, status: AttendanceStatus) => {
      updateDb((prev) => {
        const student = prev.users.find((u) => u.id === studentId);
        if (!student) return prev;
        return {
          ...prev,
          attendanceSessions: prev.attendanceSessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  records: {
                    ...s.records,
                    [studentId]: {
                      studentId: student.id,
                      studentName: student.name,
                      campusId: student.campusId,
                      status,
                      method: 'manual',
                      markedAt: new Date().toISOString(),
                    },
                  },
                }
              : s
          ),
        };
      });
    },
    [updateDb]
  );

  const getStudentAttendanceSummary = useCallback(
    (studentId: string) => {
      if (!db) {
        return {
          courses: [],
          overallAttended: 0,
          overallTotal: 0,
          overallPercentage: 100,
          atRisk: false,
        };
      }

      const enrolledCourses = db.courses.filter((c) =>
        c.enrolledStudentIds.includes(studentId)
      );
      let overallAttended = 0;
      let overallTotal = 0;

      const courses: StudentCourseAttendance[] = enrolledCourses.map((course) => {
        const sessions = db.attendanceSessions.filter((s) => s.courseId === course.id);
        let attended = 0;
        let total = 0;

        for (const sess of sessions) {
          const rec = sess.records[studentId];
          if (sess.status === 'closed' || rec) {
            total += 1;
            if (rec && (rec.status === 'present' || rec.status === 'late')) {
              attended += 1;
            }
          }
        }

        overallAttended += attended;
        overallTotal += total;
        const percentage = total === 0 ? 100 : Math.round((attended / total) * 100);
        return {
          courseId: course.id,
          courseCode: course.code,
          courseTitle: course.title,
          attended,
          total,
          percentage,
          atRisk: total > 0 && percentage < 75,
        };
      });

      const overallPercentage =
        overallTotal === 0 ? 100 : Math.round((overallAttended / overallTotal) * 100);

      return {
        courses,
        overallAttended,
        overallTotal,
        overallPercentage,
        atRisk: overallTotal > 0 && overallPercentage < 75,
      };
    },
    [db]
  );

  // Events Actions
  const createEvent = useCallback(
    (input: {
      title: string;
      description: string;
      category: EventCategory;
      department: DepartmentName;
      location: string;
      date: string;
      startTime: string;
      endTime: string;
      capacity: number;
    }) => {
      if (!currentUser) return { ok: false, error: 'Authentication required.' };
      if (!input.title.trim() || !input.location.trim() || !input.date) {
        return { ok: false, error: 'Title, date, and location are required.' };
      }

      const newEvent: CampusEvent = {
        id: `evt-${Date.now()}`,
        title: input.title.trim(),
        description: input.description.trim() || 'Campus engineering department event.',
        category: input.category,
        department: input.department,
        location: input.location.trim(),
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        capacity: Math.max(5, input.capacity),
        rsvpUserIds: [],
        organizerName: currentUser.name,
      };

      updateDb((prev) => ({
        ...prev,
        events: [...prev.events, newEvent].sort((a, b) => a.date.localeCompare(b.date)),
      }));

      pushToast({
        title: 'Campus event published',
        subtitle: `${newEvent.title} · ${newEvent.date}`,
        priority: 'success',
      });

      return { ok: true };
    },
    [currentUser, updateDb, pushToast]
  );

  const toggleEventRsvp = useCallback(
    (eventId: string) => {
      if (!db || !currentUser) {
        return { ok: false, message: 'Sign in to RSVP for campus events.' };
      }
      const event = db.events.find((e) => e.id === eventId);
      if (!event) return { ok: false, message: 'Event not found.' };

      const alreadyRsvped = event.rsvpUserIds.includes(currentUser.id);
      if (!alreadyRsvped && event.rsvpUserIds.length >= event.capacity) {
        return { ok: false, message: 'This event has reached full capacity.' };
      }

      updateDb((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                rsvpUserIds: alreadyRsvped
                  ? e.rsvpUserIds.filter((uid) => uid !== currentUser.id)
                  : [...e.rsvpUserIds, currentUser.id],
              }
            : e
        ),
      }));

      return {
        ok: true,
        message: alreadyRsvped
          ? `Cancelled RSVP for ${event.title}.`
          : `Confirmed seat for ${event.title}.`,
      };
    },
    [db, currentUser, updateDb]
  );

  const deleteEvent = useCallback(
    (eventId: string) => {
      updateDb((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== eventId),
      }));
    },
    [updateDb]
  );

  // Announcements Actions
  const publishAnnouncement = useCallback(
    (input: {
      title: string;
      body: string;
      priority: AnnouncementPriority;
      department: DepartmentName | 'All Departments';
      isPublic: boolean;
    }) => {
      if (!currentUser) return { ok: false, error: 'Authentication required.' };
      if (!input.title.trim() || !input.body.trim()) {
        return { ok: false, error: 'Title and announcement message are required.' };
      }

      const announcement: CampusAnnouncement = {
        id: `ann-${Date.now()}`,
        title: input.title.trim(),
        body: input.body.trim(),
        priority: input.priority,
        department: input.department,
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorRole: currentUser.role,
        isPublic: input.isPublic,
        createdAt: new Date().toISOString(),
      };

      updateDb(
        (prev) => ({
          ...prev,
          announcements: [announcement, ...prev.announcements],
        }),
        { type: 'ANNOUNCEMENT_PUBLISHED', payload: announcement }
      );

      pushToast({
        title: announcement.title,
        subtitle: `Broadcast to ${announcement.department} · ${announcement.authorName}`,
        priority: announcement.priority,
        announcementId: announcement.id,
      });

      return { ok: true };
    },
    [currentUser, updateDb, pushToast]
  );

  const markAnnouncementRead = useCallback(
    (announcementId: string) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const existing = prev.readAnnouncementsByUser[currentUser.id] ?? [];
        if (existing.includes(announcementId)) return prev;
        return {
          ...prev,
          readAnnouncementsByUser: {
            ...prev.readAnnouncementsByUser,
            [currentUser.id]: [...existing, announcementId],
          },
        };
      });
    },
    [currentUser, updateDb]
  );

  const markAllAnnouncementsRead = useCallback(() => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      readAnnouncementsByUser: {
        ...prev.readAnnouncementsByUser,
        [currentUser.id]: prev.announcements.map((a) => a.id),
      },
    }));
  }, [currentUser, updateDb]);

  // Resources & Bookings
  const createResource = useCallback(
    (input: {
      name: string;
      code: string;
      category: ResourceCategory;
      department: DepartmentName;
      location: string;
      capacity: number;
      specs: string;
    }) => {
      if (!currentUser) return { ok: false, error: 'Authentication required.' };
      if (!input.name.trim() || !input.code.trim()) {
        return { ok: false, error: 'Resource name and asset code are required.' };
      }

      const resource: DepartmentResource = {
        id: `res-${Date.now()}`,
        name: input.name.trim(),
        code: input.code.trim().toUpperCase(),
        category: input.category,
        department: input.department,
        location: input.location.trim() || 'Engineering Wing A',
        capacity: Math.max(1, input.capacity),
        status: 'Available',
        specs: input.specs.trim() || 'Standard department specification',
        custodianName: currentUser.name,
      };

      updateDb((prev) => ({
        ...prev,
        resources: [resource, ...prev.resources],
      }));

      pushToast({
        title: `Added ${resource.name}`,
        subtitle: `${resource.code} · ${resource.department}`,
        priority: 'success',
      });

      return { ok: true };
    },
    [currentUser, updateDb, pushToast]
  );

  const updateResourceStatus = useCallback(
    (resourceId: string, status: ResourceStatus) => {
      updateDb((prev) => ({
        ...prev,
        resources: prev.resources.map((r) =>
          r.id === resourceId ? { ...r, status } : r
        ),
      }));
    },
    [updateDb]
  );

  const createBooking = useCallback(
    (input: {
      resourceId: string;
      date: string;
      startTime: string;
      endTime: string;
      purpose: string;
    }) => {
      if (!db || !currentUser) return { ok: false, error: 'Sign in to reserve resources.' };
      const resource = db.resources.find((r) => r.id === input.resourceId);
      if (!resource) return { ok: false, error: 'Resource not found.' };
      if (!input.date || !input.purpose.trim()) {
        return { ok: false, error: 'Date and booking purpose are required.' };
      }
      if (timeToMinutes(input.endTime) <= timeToMinutes(input.startTime)) {
        return { ok: false, error: 'End time must be after start time.' };
      }

      // Check existing approved booking overlap
      const conflict = db.bookings.find(
        (b) =>
          b.resourceId === input.resourceId &&
          b.date === input.date &&
          b.status === 'approved' &&
          timeToMinutes(input.startTime) < timeToMinutes(b.endTime) &&
          timeToMinutes(input.endTime) > timeToMinutes(b.startTime)
      );
      if (conflict) {
        return {
          ok: false,
          error: `Conflicts with an approved reservation (${conflict.startTime}–${conflict.endTime}) by ${conflict.requesterName}.`,
        };
      }

      const autoApprove = currentUser.role === 'staff' || currentUser.role === 'faculty';
      updateDb((prev) => ({
        ...prev,
        bookings: [
          {
            id: `bk-${Date.now()}`,
            resourceId: resource.id,
            resourceName: resource.name,
            requesterId: currentUser.id,
            requesterName: currentUser.name,
            requesterRole: currentUser.role,
            department: currentUser.department,
            date: input.date,
            startTime: input.startTime,
            endTime: input.endTime,
            purpose: input.purpose.trim(),
            status: autoApprove ? 'approved' : 'pending',
            createdAt: new Date().toISOString(),
          },
          ...prev.bookings,
        ],
      }));

      pushToast({
        title: autoApprove ? 'Resource reservation confirmed' : 'Reservation request submitted',
        subtitle: `${resource.name} · ${input.date} (${input.startTime}–${input.endTime})`,
        priority: 'success',
      });

      return { ok: true };
    },
    [db, currentUser, updateDb, pushToast]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus) => {
      updateDb((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status } : b
        ),
      }));
    },
    [updateDb]
  );

  // Academic Schedules
  const addScheduleSlot = useCallback(
    (input: {
      courseId: string;
      dayOfWeek: DayOfWeek;
      startTime: string;
      endTime: string;
      room: string;
      type: 'Lecture' | 'Lab' | 'Tutorial';
    }) => {
      if (!db || !currentUser) return { ok: false, error: 'Authentication required.' };
      const course = db.courses.find((c) => c.id === input.courseId);
      if (!course) return { ok: false, error: 'Select a valid course.' };
      if (!input.room.trim()) return { ok: false, error: 'Room assignment is required.' };

      const startMin = timeToMinutes(input.startTime);
      const endMin = timeToMinutes(input.endTime);
      if (endMin <= startMin) {
        return { ok: false, error: 'End time must be later than start time.' };
      }

      const normalizedRoom = input.room.trim().toLowerCase();
      const conflict = db.schedules.find(
        (slot) =>
          slot.dayOfWeek === input.dayOfWeek &&
          slot.room.trim().toLowerCase() === normalizedRoom &&
          startMin < timeToMinutes(slot.endTime) &&
          endMin > timeToMinutes(slot.startTime)
      );

      if (conflict) {
        return {
          ok: false,
          error: `Room conflict detected: ${conflict.room} is booked for ${conflict.courseCode} (${conflict.startTime}–${conflict.endTime}) on ${conflict.dayOfWeek}.`,
          conflict,
        };
      }

      const newSlot: ScheduleSlot = {
        id: `sch-${Date.now()}`,
        courseId: course.id,
        courseCode: course.code,
        courseTitle: course.title,
        department: course.department,
        semester: course.semester,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        room: input.room.trim(),
        instructorName: course.facultyName,
        type: input.type,
      };

      updateDb((prev) => ({
        ...prev,
        schedules: [...prev.schedules, newSlot],
      }));

      pushToast({
        title: `Scheduled ${course.code} (${input.dayOfWeek})`,
        subtitle: `${input.startTime}–${input.endTime} · ${input.room.trim()}`,
        priority: 'success',
      });

      return { ok: true };
    },
    [db, currentUser, updateDb, pushToast]
  );

  const deleteScheduleSlot = useCallback(
    (slotId: string) => {
      updateDb((prev) => ({
        ...prev,
        schedules: prev.schedules.filter((s) => s.id !== slotId),
      }));
    },
    [updateDb]
  );

  const updateUserRole = useCallback(
    (userId: string, role: UserRole) => {
      updateDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      }));
      pushToast({
        title: 'Access role updated',
        subtitle: `Assigned role: ${role}`,
        priority: 'normal',
      });
    },
    [updateDb, pushToast]
  );

  const value: CampusContextValue = {
    db,
    isReady,
    currentUser,
    effectiveRole,
    previewAsStudent,
    setPreviewAsStudent,
    unreadAnnouncementsCount,
    liveToasts,
    dismissToast,
    pushToast,
    signIn,
    registerAccount,
    signOut,
    startAttendanceSession,
    rotateSessionCode,
    closeAttendanceSession,
    submitStudentCheckIn,
    markManualAttendance,
    getStudentAttendanceSummary,
    createEvent,
    toggleEventRsvp,
    deleteEvent,
    publishAnnouncement,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    createResource,
    updateResourceStatus,
    createBooking,
    updateBookingStatus,
    addScheduleSlot,
    deleteScheduleSlot,
    updateUserRole,
  };

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
}

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used inside CampusProvider');
  return ctx;
}
