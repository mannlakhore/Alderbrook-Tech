'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CheckSquare,
  Clock,
  Layers,
  QrCode,
} from 'lucide-react';
import { useCampus } from '@/lib/campus-store';

interface OverviewViewProps {
  onNavigate: (tab: string) => void;
}

export function OverviewView({ onNavigate }: OverviewViewProps) {
  const {
    db,
    currentUser,
    effectiveRole,
    previewAsStudent,
    unreadAnnouncementsCount,
    getStudentAttendanceSummary,
  } = useCampus();

  const isStaffOrFaculty = effectiveRole === 'faculty' || effectiveRole === 'staff';

  const activeSessions = useMemo(() => {
    if (!db) return [];
    return db.attendanceSessions.filter((s) => s.status === 'open');
  }, [db]);

  const targetStudentId = useMemo(() => {
    if (!currentUser) return 'usr-student-1';
    if (previewAsStudent && currentUser.role !== 'student') return 'usr-student-1';
    return currentUser.id;
  }, [currentUser, previewAsStudent]);

  const studentSummary = useMemo(
    () => getStudentAttendanceSummary(targetStudentId),
    [getStudentAttendanceSummary, targetStudentId]
  );

  const atRiskStudents = useMemo(() => {
    if (!db || !isStaffOrFaculty) return [];
    return db.users
      .filter((u) => u.role === 'student')
      .map((u) => ({
        user: u,
        summary: getStudentAttendanceSummary(u.id),
      }))
      .filter((entry) => entry.summary.atRisk);
  }, [db, isStaffOrFaculty, getStudentAttendanceSummary]);

  const pendingBookings = useMemo(() => {
    if (!db) return [];
    return db.bookings.filter((b) => b.status === 'pending');
  }, [db]);

  const upcomingEvents = useMemo(() => {
    if (!db) return [];
    return [...db.events].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  }, [db]);

  const recentAnnouncements = useMemo(() => {
    if (!db) return [];
    return db.announcements.slice(0, 3);
  }, [db]);

  const fridaySchedule = useMemo(() => {
    if (!db) return [];
    // Show today's (Fri) or Mon/Wed classes so the overview is always rich
    const todaySlots = db.schedules.filter((s) => s.dayOfWeek === 'Fri');
    return todaySlots.length >= 2 ? todaySlots : db.schedules.slice(0, 4);
  }, [db]);

  if (!db || !currentUser) return null;

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            {effectiveRole === 'student'
              ? 'Student Academic Portal'
              : effectiveRole === 'faculty'
              ? 'Faculty Operations Workspace'
              : 'Department Administration Dashboard'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Welcome back, {currentUser.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            <span>{currentUser.department}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="font-mono text-xs text-slate-500">{currentUser.campusId}</span>
            {currentUser.semester && (
              <>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>Semester {currentUser.semester}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isStaffOrFaculty ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <QrCode className="h-4 w-4" />
                Attendance Session
              </button>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:border-slate-900 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Bell className="h-4 w-4" />
                Broadcast Notice
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <CheckSquare className="h-4 w-4" />
              Check In with Code
            </button>
          )}
        </div>
      </div>

      {/* Active Live Attendance Banner (when open session exists) */}
      {activeSessions.length > 0 && (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-800">
              Live Attendance Window Open · {activeSessions[0].courseCode}
            </p>
            <h2 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
              {activeSessions[0].courseTitle}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Instructor: {activeSessions[0].facultyName} · Started {activeSessions[0].startTime} ·{' '}
              <span className="font-mono tabular-nums">
                {Object.keys(activeSessions[0].records).length} checked in
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {isStaffOrFaculty ? 'Open Live Board' : 'Enter Session Code'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Key Metrics Strip (Single-Elevation Flat Hairline Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {isStaffOrFaculty ? (
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Active Attendance Sessions</p>
              <p className="font-mono text-3xl font-semibold text-slate-900 mt-2 tabular-nums">
                {activeSessions.length}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {db.attendanceSessions.length} total sessions logged this term
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Below 75% Attendance Alert</p>
              <p
                className={`font-mono text-3xl font-semibold mt-2 tabular-nums ${
                  atRiskStudents.length > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {atRiskStudents.length}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Automated compliance threshold monitor
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Pending Lab Reservations</p>
              <p className="font-mono text-3xl font-semibold text-slate-900 mt-2 tabular-nums">
                {pendingBookings.length}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {db.resources.filter((r) => r.status === 'Available').length} of{' '}
                {db.resources.length} resources available
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Unread Campus Notices</p>
              <p className="font-mono text-3xl font-semibold text-slate-900 mt-2 tabular-nums">
                {unreadAnnouncementsCount}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {db.announcements.length} notices in real-time feed
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Overall Attendance Rate</p>
              <p
                className={`font-mono text-3xl font-semibold mt-2 tabular-nums ${
                  studentSummary.atRisk ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {studentSummary.overallPercentage}%
              </p>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                {studentSummary.overallAttended} of {studentSummary.overallTotal} sessions attended
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Enrolled Engineering Courses</p>
              <p className="font-mono text-3xl font-semibold text-slate-900 mt-2 tabular-nums">
                {studentSummary.courses.length}
              </p>
              <p className="text-xs text-slate-600 mt-1">Fall 2026 · Semester 5</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Upcoming Event RSVPs</p>
              <p className="font-mono text-3xl font-semibold text-slate-900 mt-2 tabular-nums">
                {db.events.filter((e) => e.rsvpUserIds.includes(currentUser.id)).length}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {db.events.length} scheduled campus events
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Unread Announcements</p>
              <p className="font-mono text-3xl font-semibold text-slate-900 mt-2 tabular-nums">
                {unreadAnnouncementsCount}
              </p>
              <p className="text-xs text-slate-600 mt-1">Real-time department notifications</p>
            </div>
          </>
        )}
      </div>

      {/* Main 2-Column Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Schedule & Compliance / Attendance */}
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Academic Schedule */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Upcoming Academic Schedule
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Synchronized room assignments across engineering wings
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('schedules')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
              >
                Full timetable
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {fridaySchedule.map((slot) => (
                <div
                  key={slot.id}
                  className="py-3.5 flex items-center justify-between gap-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-700">{slot.courseCode}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{slot.type}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{slot.room}</span>
                    </p>
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {slot.courseTitle}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-medium text-slate-800 tabular-nums">
                      {slot.dayOfWeek} {slot.startTime}–{slot.endTime}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{slot.instructorName}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Role-Specific Alert Panel */}
          {isStaffOrFaculty ? (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    Automated Attendance Watchlist
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Students currently below the 75% institutional minimum
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                >
                  Open tracker
                </button>
              </div>

              {atRiskStudents.length === 0 ? (
                <p className="text-sm text-slate-600">
                  All enrolled students are currently above the 75% attendance threshold.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {atRiskStudents.map(({ user, summary }) => (
                    <div
                      key={user.id}
                      className="py-3 flex items-center justify-between gap-4 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {user.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono">{user.campusId}</span> · {user.department}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold text-amber-700 tabular-nums">
                          {summary.overallPercentage}%
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {summary.overallAttended}/{summary.overallTotal} sessions
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    Course Attendance Standing
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Minimum 75% required for Fall 2026 examination eligibility
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                >
                  Full ledger
                </button>
              </div>
              <div className="space-y-4">
                {studentSummary.courses.map((course) => (
                  <div key={course.courseId}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800 truncate pr-2">
                        <span className="font-mono text-slate-500 mr-1.5">{course.courseCode}</span>
                        {course.courseTitle}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums shrink-0 ${
                          course.atRisk ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {course.percentage}% ({course.attended}/{course.total})
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          course.atRisk ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${course.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Recent Notices & Upcoming Events */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Latest Announcements
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {recentAnnouncements.map((ann) => (
                <div key={ann.id} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-xs text-slate-500">
                    <span
                      className={
                        ann.priority === 'urgent'
                          ? 'font-semibold text-red-700'
                          : ann.priority === 'academic'
                          ? 'font-semibold text-emerald-700'
                          : 'text-slate-600'
                      }
                    >
                      {ann.priority === 'urgent'
                        ? 'Urgent'
                        : ann.priority === 'academic'
                        ? 'Academic'
                        : 'Notice'}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{ann.department}</span>
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{ann.title}</p>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ann.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Upcoming Campus Events
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
              >
                Open calendar
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="py-3 flex items-start justify-between gap-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{ev.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-mono tabular-nums">{ev.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{ev.location}</span>
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0 mt-0.5">
                    {ev.startTime}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {isStaffOrFaculty && pendingBookings.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-slate-500" />
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Resource Requests Awaiting Review
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('resources')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                >
                  Review
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {pendingBookings.slice(0, 2).map((bk) => (
                  <div key={bk.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-slate-900">{bk.resourceName}</p>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      <span className="font-mono tabular-nums">
                        {bk.date} {bk.startTime}–{bk.endTime}
                      </span>
                      <span>· {bk.requesterName}</span>
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
