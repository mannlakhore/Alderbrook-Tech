'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import type { CampusEvent, DepartmentName, EventCategory } from '@/lib/campus-types';

const CATEGORIES: Array<EventCategory | 'All'> = [
  'All',
  'Symposium',
  'Hackathon',
  'Workshop',
  'Academic',
  'Seminar',
];

const DEPARTMENTS: DepartmentName[] = [
  'Computer Science',
  'Robotics & Mechatronics',
  'Electrical Engineering',
  'Civil & Systems',
  'Campus Operations',
];

function getMonthDays(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

  // Padding previous month
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();
  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, d);
    cells.push({
      dateStr: `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(d).padStart(2, '0')}`,
      dayNum: d,
      inMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      dateStr: `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      dayNum: d,
      inMonth: true,
    });
  }

  while (cells.length % 7 !== 0) {
    const nextDay = cells.length - (startWeekday + daysInMonth) + 1;
    const nextDate = new Date(year, monthIndex + 1, nextDay);
    cells.push({
      dateStr: `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(nextDay).padStart(2, '0')}`,
      dayNum: nextDay,
      inMonth: false,
    });
  }

  return cells;
}

export function EventCalendarView() {
  const { db, currentUser, effectiveRole, createEvent, toggleEventRsvp, deleteEvent, pushToast } =
    useCampus();

  const isStaffOrFaculty = effectiveRole === 'faculty' || effectiveRole === 'staff';

  const [viewMode, setViewMode] = useState<'month' | 'agenda'>('month');
  const [cursorYear, setCursorYear] = useState(2026);
  const [cursorMonth, setCursorMonth] = useState(10); // November 2026 (0-indexed)
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>('2026-11-30');
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('Workshop');
  const [department, setDepartment] = useState<DepartmentName>('Computer Science');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('2026-12-03');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('16:00');
  const [capacity, setCapacity] = useState(80);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    if (!db) return [];
    const q = searchQuery.trim().toLowerCase();
    return db.events
      .filter((e) => (categoryFilter === 'All' ? true : e.category === categoryFilter))
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q)
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [db, categoryFilter, searchQuery]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CampusEvent[]> = {};
    for (const ev of filteredEvents) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [filteredEvents]);

  const monthCells = useMemo(() => getMonthDays(cursorYear, cursorMonth), [cursorYear, cursorMonth]);
  const monthLabel = new Date(cursorYear, cursorMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  if (!db || !currentUser) return null;

  const shiftMonth = (delta: number) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
  };

  const handleRsvp = (eventId: string) => {
    const res = toggleEventRsvp(eventId);
    pushToast({
      title: res.ok ? 'RSVP Updated' : 'RSVP Failed',
      subtitle: res.message,
      priority: res.ok ? 'success' : 'error',
    });
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = createEvent({
      title,
      description,
      category,
      department,
      location,
      date,
      startTime,
      endTime,
      capacity,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Unable to publish event.');
      return;
    }
    setTitle('');
    setDescription('');
    setLocation('');
    setShowCreateModal(false);
    setSelectedDateStr(date);
  };

  const selectedDayEvents = selectedDateStr ? eventsByDate[selectedDateStr] ?? [] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-emerald-700">Campus Schedule &amp; RSVPs</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Event Calendar
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Explore upcoming symposiums, workshops, and academic deadlines across all engineering
            schools.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Month Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('agenda')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'agenda'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Agenda List
            </button>
          </div>

          {isStaffOrFaculty && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Publish Event
            </button>
          )}
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events or rooms..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>
      </div>

      {viewMode === 'month' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Month Grid */}
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {monthLabel}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCursorYear(2026);
                    setCursorMonth(10);
                  }}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 text-center text-xs font-semibold text-slate-500 py-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
              {monthCells.map((cell) => {
                const dayEvents = eventsByDate[cell.dateStr] ?? [];
                const isSelected = selectedDateStr === cell.dateStr;
                const isToday = cell.dateStr === '2026-11-27';
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDateStr(cell.dateStr)}
                    className={`min-h-[86px] p-2 text-left flex flex-col justify-between transition-colors ${
                      !cell.inMonth ? 'bg-slate-50/50 text-slate-400' : 'bg-white text-slate-900'
                    } ${
                      isSelected
                        ? 'ring-2 ring-inset ring-emerald-600 bg-emerald-50/30'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isToday
                            ? 'font-bold text-emerald-700 underline underline-offset-4'
                            : 'font-medium'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="font-mono text-[10px] font-semibold text-emerald-700 tabular-nums">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 mt-1">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <p
                          key={ev.id}
                          className="text-[11px] font-medium text-slate-800 truncate bg-emerald-50 border border-emerald-200/70 rounded px-1.5 py-0.5"
                        >
                          {ev.title}
                        </p>
                      ))}
                      {dayEvents.length > 2 && (
                        <p className="text-[10px] text-slate-500">+{dayEvents.length - 2} more</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Side Panel */}
          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <p className="text-xs font-medium text-slate-500">Selected Date</p>
            <h3 className="font-display text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {selectedDateStr ?? 'Pick a day'}
            </h3>

            <div className="mt-4 flex-1 space-y-4">
              {selectedDayEvents.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl px-4">
                  <Calendar className="h-6 w-6 text-slate-400 mx-auto" />
                  <p className="text-sm font-medium text-slate-700 mt-2">No events on this date</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Select a highlighted date or switch to Agenda List to browse all campus events.
                  </p>
                </div>
              ) : (
                selectedDayEvents.map((ev) => {
                  const rsvped = ev.rsvpUserIds.includes(currentUser.id);
                  return (
                    <div
                      key={ev.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5"
                    >
                      <p className="text-xs text-slate-500">
                        {ev.category} · {ev.department}
                      </p>
                      <h4 className="font-display text-base font-semibold text-slate-900">
                        {ev.title}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>
                      <div className="text-xs text-slate-600 space-y-1 pt-1">
                        <p className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span className="font-mono tabular-nums">
                            {ev.startTime}–{ev.endTime}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          <span>{ev.location}</span>
                        </p>
                      </div>
                      <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {ev.rsvpUserIds.length}/{ev.capacity} seats
                        </span>
                        <div className="flex items-center gap-2">
                          {isStaffOrFaculty && (
                            <button
                              type="button"
                              onClick={() => deleteEvent(ev.id)}
                              aria-label={`Delete ${ev.title}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRsvp(ev.id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                              rsvped
                                ? 'bg-slate-900 text-white hover:bg-slate-800'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {rsvped ? 'Cancel RSVP' : 'RSVP Seat'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Agenda List View */
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {filteredEvents.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-700">No events match your filters.</p>
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const rsvped = ev.rsvpUserIds.includes(currentUser.id);
              return (
                <div
                  key={ev.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="flex items-start gap-5 min-w-0">
                    <div className="w-28 shrink-0">
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {ev.date}
                      </p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                        {ev.startTime}–{ev.endTime}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {ev.category} · {ev.department} · {ev.location}
                      </p>
                      <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 max-w-2xl">{ev.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {ev.rsvpUserIds.length}/{ev.capacity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRsvp(ev.id)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        rsvped
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {rsvped ? 'RSVP Confirmed' : 'Reserve Seat'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Publish Event Modal (Faculty & Staff) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            onClick={() => setShowCreateModal(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Publish Campus Event
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Embedded Linux Kernel Workshop"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EventCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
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

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Turing Hall 204"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
                  <input
                    type="number"
                    min={5}
                    max={1000}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share prerequisites, speakers, or agenda details..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  Publish Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
