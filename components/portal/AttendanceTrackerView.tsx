'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Play,
  QrCode,
  RefreshCw,
  Square,
} from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import type { AttendanceStatus } from '@/lib/campus-types';

export function AttendanceTrackerView() {
  const {
    db,
    currentUser,
    effectiveRole,
    previewAsStudent,
    startAttendanceSession,
    rotateSessionCode,
    closeAttendanceSession,
    submitStudentCheckIn,
    markManualAttendance,
    getStudentAttendanceSummary,
  } = useCampus();

  const isInstructor = effectiveRole === 'faculty' || effectiveRole === 'staff';
  const [selectedCourseId, setSelectedCourseId] = useState<string>('crs-cs301');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [studentCodeInput, setStudentCodeInput] = useState('');
  const [checkInFeedback, setCheckInFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);

  const openSessions = useMemo(() => {
    if (!db) return [];
    return db.attendanceSessions.filter((s) => s.status === 'open');
  }, [db]);

  const activeSession = useMemo(() => {
    if (!db) return null;
    if (selectedSessionId) {
      const found = db.attendanceSessions.find((s) => s.id === selectedSessionId);
      if (found) return found;
    }
    return db.attendanceSessions[0] ?? null;
  }, [db, selectedSessionId]);

  const activeSessionId = activeSession?.id;
  const activeSessionStatus = activeSession?.status;
  const activeCodeRotatedAt = activeSession?.codeRotatedAt;
  const activeRotationInterval = activeSession?.rotationIntervalSec;

  // Auto-countdown & automatic 60-second code rotation for open sessions in instructor view
  useEffect(() => {
    if (
      !activeSessionId ||
      activeSessionStatus !== 'open' ||
      activeCodeRotatedAt === undefined ||
      activeRotationInterval === undefined
    ) {
      return;
    }

    const updateTick = () => {
      const elapsedSec = Math.floor((Date.now() - activeCodeRotatedAt) / 1000);
      const remaining = activeRotationInterval - elapsedSec;
      if (remaining <= 0) {
        if (isInstructor) {
          rotateSessionCode(activeSessionId);
        }
        setSecondsLeft(activeRotationInterval);
      } else {
        setSecondsLeft(remaining);
      }
    };

    const timer = window.setInterval(updateTick, 1000);
    return () => window.clearInterval(timer);
  }, [
    activeSessionId,
    activeSessionStatus,
    activeCodeRotatedAt,
    activeRotationInterval,
    isInstructor,
    rotateSessionCode,
  ]);

  const targetStudentId = useMemo(() => {
    if (!currentUser) return 'usr-student-1';
    if (previewAsStudent && currentUser.role !== 'student') return 'usr-student-1';
    return currentUser.id;
  }, [currentUser, previewAsStudent]);

  const studentSummary = useMemo(
    () => getStudentAttendanceSummary(targetStudentId),
    [getStudentAttendanceSummary, targetStudentId]
  );

  const enrolledRoster = useMemo(() => {
    if (!db || !activeSession) return [];
    const course = db.courses.find((c) => c.id === activeSession.courseId);
    const ids = course?.enrolledStudentIds ?? [];
    return ids
      .map((id) => db.users.find((u) => u.id === id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u));
  }, [db, activeSession]);

  if (!db || !currentUser) return null;

  const handleLaunchSession = () => {
    const created = startAttendanceSession(selectedCourseId);
    if (created) {
      setSelectedSessionId(created.id);
    }
  };

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitStudentCheckIn(studentCodeInput);
    setCheckInFeedback(res);
    if (res.ok) {
      setStudentCodeInput('');
    }
  };

  const handleExportCsv = () => {
    if (!activeSession) return;
    const headers = [
      'Session Date',
      'Course Code',
      'Course Title',
      'Student ID',
      'Student Name',
      'Status',
      'Verification Method',
      'Marked At',
      'Cumulative Attendance %',
    ];
    const rows = enrolledRoster.map((stu) => {
      const rec = activeSession.records[stu.id];
      const summary = getStudentAttendanceSummary(stu.id);
      return [
        activeSession.sessionDate,
        activeSession.courseCode,
        `"${activeSession.courseTitle}"`,
        stu.campusId,
        `"${stu.name}"`,
        rec?.status ?? (activeSession.status === 'open' ? 'pending' : 'absent'),
        rec?.method ?? 'none',
        rec?.markedAt ?? '',
        `${summary.overallPercentage}%`,
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_${activeSession.courseCode}_${activeSession.sessionDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Student Attendance View
  if (!isInstructor) {
    return (
      <div className="space-y-8">
        <div className="pb-5 border-b border-slate-200">
          <p className="text-xs font-medium text-emerald-700">Automated Student Check-In</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Attendance Tracker
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Submit the live rotating 6-character code displayed in class to log verified presence.
          </p>
        </div>

        {/* Code Check-In Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Enter Live Session Code
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Codes rotate automatically every 60 seconds for verified in-room attendance.
              </p>

              <form onSubmit={handleStudentSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  maxLength={6}
                  value={studentCodeInput}
                  onChange={(e) => {
                    setStudentCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                    setCheckInFeedback(null);
                  }}
                  placeholder="e.g. K7M4P9"
                  aria-label="6-character attendance session code"
                  className="flex-1 px-4 py-3 font-mono text-lg tracking-[0.28em] uppercase bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
                <button
                  type="submit"
                  className="px-6 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Verify Presence
                </button>
              </form>

              {checkInFeedback && (
                <div
                  className={`mt-4 px-4 py-3 rounded-lg border text-sm flex items-start gap-2.5 ${
                    checkInFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {checkInFeedback.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <span>{checkInFeedback.message}</span>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-6">
              <p className="text-xs font-semibold text-slate-700 mb-3">
                Currently Open Class Sessions ({openSessions.length})
              </p>
              {openSessions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No open attendance sessions right now. When your instructor starts a session, it
                  will appear here immediately.
                </p>
              ) : (
                <div className="space-y-3">
                  {openSessions.map((sess) => {
                    const checked = sess.records[targetStudentId]?.status === 'present';
                    return (
                      <div
                        key={sess.id}
                        className="p-3.5 rounded-lg bg-slate-50 border border-slate-200"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            {sess.courseCode}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              checked ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {checked ? 'Checked In' : 'Awaiting Code'}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-800 mt-0.5">
                          {sess.courseTitle}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {sess.facultyName} · Active Code:{' '}
                          <button
                            type="button"
                            onClick={() => setStudentCodeInput(sess.activeCode)}
                            className="font-mono font-semibold text-emerald-700 hover:underline"
                            title="Fill active demo session code"
                          >
                            {sess.activeCode}
                          </button>
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Course Attendance Ledger */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Course-by-Course Attendance Record
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Overall standing:{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {studentSummary.overallPercentage}%
                </span>{' '}
                ({studentSummary.overallAttended}/{studentSummary.overallTotal} sessions)
              </p>
            </div>
            {studentSummary.atRisk && (
              <span className="text-xs font-semibold text-amber-700 inline-flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Below 75% threshold
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Course</th>
                  <th className="py-3 px-4 text-right">Attended</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                  <th className="py-3 px-6">Standing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {studentSummary.courses.map((c) => (
                  <tr key={c.courseId} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6">
                      <span className="font-mono text-xs text-slate-500 mr-2">{c.courseCode}</span>
                      <span className="font-medium text-slate-900">{c.courseTitle}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {c.attended} / {c.total}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {c.percentage}%
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`text-xs font-semibold ${
                          c.atRisk ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {c.atRisk ? 'Warning (< 75%)' : 'Compliant'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // Faculty & Staff Automated Attendance Board
  const presentCount = activeSession
    ? Object.values(activeSession.records).filter((r) => r.status === 'present').length
    : 0;
  const lateCount = activeSession
    ? Object.values(activeSession.records).filter((r) => r.status === 'late').length
    : 0;
  const absentCount = activeSession
    ? enrolledRoster.filter(
        (stu) =>
          activeSession.records[stu.id]?.status === 'absent' ||
          (activeSession.status === 'closed' && !activeSession.records[stu.id])
      ).length
    : 0;

  return (
    <div className="space-y-8">
      {/* Header + Launch Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Automated Attendance Engine · Rotating Code + Roster
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Attendance Tracker
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Start a rotating-code session for students to check in automatically, override roster
            statuses, and export compliance reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            aria-label="Select course to start attendance session"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          >
            {db.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleLaunchSession}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            Start Live Session
          </button>
        </div>
      </div>

      {/* Session Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {db.attendanceSessions.slice(0, 6).map((sess) => {
          const isSelected = activeSession?.id === sess.id;
          return (
            <button
              key={sess.id}
              type="button"
              onClick={() => setSelectedSessionId(sess.id)}
              className={`px-3.5 py-2 rounded-lg border text-left transition-colors whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              <span className="font-mono text-xs font-semibold">{sess.courseCode}</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span className="font-mono text-xs tabular-nums">{sess.sessionDate}</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span
                className={`text-xs font-medium ${
                  sess.status === 'open'
                    ? isSelected
                      ? 'text-emerald-300'
                      : 'text-emerald-700'
                    : 'opacity-70'
                }`}
              >
                {sess.status === 'open' ? 'Open' : 'Closed'}
              </span>
            </button>
          );
        })}
      </div>

      {activeSession && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Live Rotating Code & QR Panel */}
          <section className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {activeSession.courseCode} · {activeSession.sessionDate}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    activeSession.status === 'open' ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {activeSession.status === 'open' ? 'Session Open' : 'Session Closed'}
                </span>
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900 mt-1">
                {activeSession.courseTitle}
              </h2>

              {activeSession.status === 'open' ? (
                <div className="mt-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-center">
                    <p className="text-xs font-medium text-slate-500">Active Rotating Code</p>
                    <p className="font-mono text-4xl font-bold tracking-[0.22em] text-slate-900 mt-2 tabular-nums">
                      {activeSession.activeCode}
                    </p>

                    <div className="mt-4 flex justify-center">
                      <div className="p-3 bg-white border border-slate-200 rounded-lg inline-block">
                        <QRCodeSVG
                          value={`AIT-ATTENDANCE:${activeSession.id}:${activeSession.activeCode}`}
                          size={140}
                          fgColor="#111827"
                          bgColor="#FFFFFF"
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                        <span>Auto-rotates in</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {secondsLeft}s
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 transition-all duration-500"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                (secondsLeft / activeSession.rotationIntervalSec) * 100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => rotateSessionCode(activeSession.id)}
                      className="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-300 hover:border-slate-900 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Rotate Now
                    </button>
                    <button
                      type="button"
                      onClick={() => closeAttendanceSession(activeSession.id)}
                      className="px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Square className="h-3.5 w-3.5" />
                      Close Session
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5 p-5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <QrCode className="h-8 w-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-800 mt-2">
                    Session Finalized
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Student self-check-in is closed. You can still update roster overrides or export
                    this session&apos;s CSV report.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums">
                  {presentCount}
                </p>
                <p className="text-xs text-slate-500">Present</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-amber-700 tabular-nums">
                  {lateCount}
                </p>
                <p className="text-xs text-slate-500">Late</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-red-700 tabular-nums">
                  {absentCount}
                </p>
                <p className="text-xs text-slate-500">Absent</p>
              </div>
            </div>
          </section>

          {/* Interactive Faculty Roster Table */}
          <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Class Roster ({enrolledRoster.length} Students)
                </h2>
                <p className="text-xs text-slate-500">
                  One-click status overrides sync instantly with student attendance ledgers.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 text-xs font-semibold text-slate-800 border border-slate-300 hover:border-slate-900 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Term Rate</th>
                    <th className="py-3 px-6 text-right">Mark Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {enrolledRoster.map((student) => {
                    const rec = activeSession.records[student.id];
                    const summary = getStudentAttendanceSummary(student.id);
                    const currentStatus = rec?.status;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-6">
                          <p className="font-medium text-slate-900">{student.name}</p>
                          <p className="font-mono text-xs text-slate-500">
                            {student.campusId} · {student.department}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {rec ? (
                            <span>
                              {rec.method === 'code' ? 'Code Verified' : 'Faculty Override'}
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-slate-400">
                                {new Date(rec.markedAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-400">Awaiting check-in</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              summary.atRisk ? 'text-amber-700' : 'text-slate-800'
                            }`}
                          >
                            {summary.overallPercentage}%
                          </span>
                          {summary.atRisk && (
                            <p className="text-[11px] font-medium text-amber-700">Below 75%</p>
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                            {(['present', 'late', 'absent'] as AttendanceStatus[]).map((st) => {
                              const active = currentStatus === st;
                              const activeStyle =
                                st === 'present'
                                  ? 'bg-emerald-600 text-white'
                                  : st === 'late'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-red-600 text-white';
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() =>
                                    markManualAttendance(activeSession.id, student.id, st)
                                  }
                                  className={`px-2.5 py-1 text-xs font-semibold rounded-md capitalize transition-colors whitespace-nowrap ${
                                    active
                                      ? activeStyle
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {st}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
