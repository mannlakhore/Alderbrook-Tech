'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Trash2, X } from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import type { DayOfWeek, DepartmentName } from '@/lib/campus-types';

const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DEPT_FILTERS: Array<DepartmentName | 'All'> = [
  'All',
  'Computer Science',
  'Robotics & Mechatronics',
  'Electrical Engineering',
  'Civil & Systems',
];

export function SchedulesView() {
  const { db, effectiveRole, addScheduleSlot, deleteScheduleSlot } = useCampus();
  const isStaffOrFaculty = effectiveRole === 'faculty' || effectiveRole === 'staff';

  const [deptFilter, setDeptFilter] = useState<DepartmentName | 'All'>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add slot state
  const [courseId, setCourseId] = useState('crs-cs301');
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('Tue');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [room, setRoom] = useState('Turing Hall 204');
  const [slotType, setSlotType] = useState<'Lecture' | 'Lab' | 'Tutorial'>('Lecture');
  const [conflictError, setConflictError] = useState<string | null>(null);

  const filteredSlots = useMemo(() => {
    if (!db) return [];
    return db.schedules
      .filter((s) => (deptFilter === 'All' ? true : s.department === deptFilter))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [db, deptFilter]);

  if (!db) return null;

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    const res = addScheduleSlot({
      courseId,
      dayOfWeek,
      startTime,
      endTime,
      room,
      type: slotType,
    });
    if (!res.ok) {
      setConflictError(res.error ?? 'Could not add schedule slot.');
      return;
    }
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Fall 2026 Timetable &amp; Room Allocation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Academic Schedules
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Weekly lecture, lab, and tutorial schedules protected by automatic room conflict
            validation.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Table View
            </button>
          </div>

          {isStaffOrFaculty && (
            <button
              type="button"
              onClick={() => {
                setConflictError(null);
                setShowAddModal(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Class Slot
            </button>
          )}
        </div>
      </div>

      {/* Department Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start inline-flex">
        {DEPT_FILTERS.map((dept) => (
          <button
            key={dept}
            type="button"
            onClick={() => setDeptFilter(dept)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              deptFilter === dept
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {dept === 'Robotics & Mechatronics'
              ? 'Robotics'
              : dept === 'Electrical Engineering'
              ? 'Electrical'
              : dept}
          </button>
        ))}
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {DAYS.map((day) => {
            const daySlots = filteredSlots.filter((s) => s.dayOfWeek === day);
            return (
              <div
                key={day}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-slate-900">{day}</span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {daySlots.length}
                  </span>
                </div>
                <div className="p-3 space-y-3 flex-1">
                  {daySlots.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No scheduled classes</p>
                  ) : (
                    daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:border-emerald-600/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                            {slot.startTime}–{slot.endTime}
                          </span>
                          {isStaffOrFaculty && (
                            <button
                              type="button"
                              onClick={() => deleteScheduleSlot(slot.id)}
                              aria-label={`Remove ${slot.courseCode} slot`}
                              className="text-slate-400 hover:text-red-600 p-0.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="font-mono text-xs font-semibold text-slate-900 mt-1.5">
                          {slot.courseCode} · {slot.type}
                        </p>
                        <p className="text-xs font-medium text-slate-800 mt-0.5 leading-snug">
                          {slot.courseTitle}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-2">
                          {slot.room} · {slot.instructorName}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Day &amp; Time</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Room</th>
                  <th className="py-3 px-4">Instructor</th>
                  {isStaffOrFaculty && <th className="py-3 px-6 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSlots.map((slot) => (
                  <tr key={slot.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {slot.dayOfWeek} · {slot.startTime}–{slot.endTime}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs text-slate-500 mr-2">
                        {slot.courseCode}
                      </span>
                      <span className="font-medium text-slate-900">{slot.courseTitle}</span>
                      <span className="text-xs text-slate-500 ml-2">({slot.type})</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">{slot.room}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{slot.instructorName}</td>
                    {isStaffOrFaculty && (
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => deleteScheduleSlot(slot.id)}
                          className="text-xs font-medium text-slate-500 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Schedule Slot Modal with Conflict Detection */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            onClick={() => setShowAddModal(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Schedule Class Session
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically validates against room and time overlaps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddSlot} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {db.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Day</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Session Type
                  </label>
                  <select
                    value={slotType}
                    onChange={(e) =>
                      setSlotType(e.target.value as 'Lecture' | 'Lab' | 'Tutorial')
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Lecture">Lecture</option>
                    <option value="Lab">Lab</option>
                    <option value="Tutorial">Tutorial</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">End</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Room / Laboratory
                </label>
                <input
                  type="text"
                  required
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="e.g. Turing Hall 204"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {conflictError && (
                <div className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{conflictError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  Add to Timetable
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
