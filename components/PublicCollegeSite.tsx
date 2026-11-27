'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  MapPin,
  Menu,
  X,
} from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import type { CampusEvent, DepartmentName } from '@/lib/campus-types';

import heroCampusImg from '@/src/assets/images/hero_campus_quad_1795790914517.jpg';
import roboticsLabImg from '@/src/assets/images/lab_robotics_mechatronics_1795790914452.jpg';
import auditoriumImg from '@/src/assets/images/auditorium_tech_symposium_1795790915525.jpg';
import commonsImg from '@/src/assets/images/commons_innovation_library_1795790914982.jpg';

interface PublicCollegeSiteProps {
  onOpenAuth: () => void;
  onEnterPortal: (initialTab?: string) => void;
}

const DEPARTMENTS = [
  {
    index: '01',
    name: 'Computer Science & Distributed Systems',
    programs: 'B.Tech · M.S. · Ph.D.',
    labs: '6 Research Labs',
    description:
      'Systems engineering, applied machine learning, cryptography, and high-throughput cloud architecture backed by dedicated H100 compute clusters.',
  },
  {
    index: '02',
    name: 'Robotics & Autonomous Mechatronics',
    programs: 'B.Tech · M.Eng.',
    labs: '5 Fabrication Bays',
    description:
      'Kinematics, embedded real-time control, SLAM perception, and multi-axis industrial robotics inside Engineering Wing B.',
  },
  {
    index: '03',
    name: 'Electrical & VLSI Engineering',
    programs: 'B.Tech · M.S.',
    labs: '8 Instrumentation Benches',
    description:
      'Semiconductor verification, FPGA synthesis, mixed-signal design, and grid-scale power electronics laboratories.',
  },
  {
    index: '04',
    name: 'Civil & Resilient Infrastructure Systems',
    programs: 'B.Tech · M.S.',
    labs: '4 Structural Rigs',
    description:
      'Seismic instrumentation, sustainable structural composites, and sensor-driven urban mobility engineering.',
  },
];

function formatDateReadable(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function PublicCollegeSite({
  onOpenAuth,
  onEnterPortal,
}: PublicCollegeSiteProps) {
  const { db, currentUser, toggleEventRsvp, pushToast } = useCampus();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [eventDeptFilter, setEventDeptFilter] = useState<DepartmentName | 'All'>('All');
  const [selectedEvent, setSelectedEvent] = useState<CampusEvent | null>(null);

  const publicAnnouncements = useMemo(() => {
    if (!db) return [];
    return db.announcements.filter((a) => a.isPublic).slice(0, 4);
  }, [db]);

  const filteredEvents = useMemo(() => {
    if (!db) return [];
    return db.events
      .filter((e) => eventDeptFilter === 'All' || e.department === eventDeptFilter)
      .slice(0, 6);
  }, [db, eventDeptFilter]);

  const openAttendanceCount = useMemo(() => {
    if (!db) return 0;
    return db.attendanceSessions.filter((s) => s.status === 'open').length;
  }, [db]);

  const handlePortalClick = (tab?: string) => {
    if (currentUser) {
      onEnterPortal(tab);
    } else {
      onOpenAuth();
    }
  };

  const handleRsvpFromPublic = (event: CampusEvent) => {
    if (!currentUser) {
      setSelectedEvent(null);
      onOpenAuth();
      return;
    }
    const res = toggleEventRsvp(event.id);
    pushToast({
      title: res.ok ? 'Event RSVP updated' : 'Unable to RSVP',
      subtitle: res.message,
      priority: res.ok ? 'success' : 'error',
    });
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Alderbrook Tech
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#academics"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Academics
            </a>
            <a
              href="#calendar"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Event Calendar
            </a>
            <a
              href="#notices"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Announcements
            </a>
            <a
              href="#facilities"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              Campus Labs
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handlePortalClick()}
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {currentUser ? 'Open Portal' : 'Campus Portal'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-slate-700 hover:text-slate-900 rounded-lg"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 flex flex-col gap-3 text-sm font-medium text-slate-700">
            <a
              href="#academics"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 hover:text-slate-900"
            >
              Academics
            </a>
            <a
              href="#calendar"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 hover:text-slate-900"
            >
              Event Calendar
            </a>
            <a
              href="#notices"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 hover:text-slate-900"
            >
              Announcements
            </a>
            <a
              href="#facilities"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 hover:text-slate-900"
            >
              Campus Labs
            </a>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section: Balanced 2-Column Split + Full-Width Metric Strip Below */}
        <section className="border-b border-slate-200 bg-slate-50/50">
          <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-emerald-700 tracking-wide mb-3">
                  Alderbrook Institute of Technology · Fall Semester 2026
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight text-slate-900 leading-[1.08] [text-wrap:balance]">
                  Engineering education built around live labs and open research.
                </h1>
                <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                  Access courses, rotating-code classroom attendance, real-time campus announcements,
                  academic schedules, and shared engineering laboratories from a single institutional
                  platform for students, faculty, and department staff.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handlePortalClick()}
                    className="px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    {currentUser ? 'Enter Campus Workspace' : 'Sign In to Campus Portal'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#calendar"
                    className="px-4 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    Explore Event Calendar
                    <ChevronRight className="h-4 w-4" />
                  </a>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                  <span>Student Portal</span>
                  <span aria-hidden="true">·</span>
                  <span>Faculty &amp; Staff Login</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {openAttendanceCount > 0
                      ? `${openAttendanceCount} Active Attendance Session Live`
                      : 'Automated Attendance Ready'}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] rounded-2xl overflow-hidden bg-slate-200 border border-slate-200">
                  <Image
                    src={heroCampusImg}
                    alt="Alderbrook Institute of Technology glass academic pavilion and courtyard lawn"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Institutional Metric Strip Below Split */}
            <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  4,820
                </p>
                <p className="text-sm text-slate-600 mt-1">Undergraduate &amp; Graduate Engineers</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  96.4%
                </p>
                <p className="text-sm text-slate-600 mt-1">2026 Industry &amp; Research Placement</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  28
                </p>
                <p className="text-sm text-slate-600 mt-1">Bookable Engineering &amp; Compute Labs</p>
              </div>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  12:1
                </p>
                <p className="text-sm text-slate-600 mt-1">Student-to-Faculty Advisory Ratio</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 01: Academic Departments & Campus Facilities */}
        <section id="academics" className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-medium text-emerald-700 mb-2">01. Academic Schools</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Four engineering departments unified on one schedule.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handlePortalClick('schedules')}
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              Inspect academic timetables
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 border-t border-slate-200 pt-8">
            {DEPARTMENTS.map((dept) => (
              <div key={dept.index} className="pb-8 border-b border-slate-200">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    {dept.index}. {dept.name}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  <span>{dept.programs}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{dept.labs}</span>
                </p>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">{dept.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 02: Asymmetric Campus Facilities & Operations Showcase */}
        <section id="facilities" className="bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-emerald-700 mb-2">02. Campus Infrastructure</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Reserve laboratories, auditoriums, and compute nodes directly through the portal.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="relative aspect-[16/10] w-full bg-slate-200">
                  <Image
                    src={roboticsLabImg}
                    alt="Robotics and mechatronics engineering laboratory with articulated robotic arm"
                    fill
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-slate-500">
                      Robotics &amp; Mechatronics · Engineering Wing B · Capacity 28
                    </p>
                    <h3 className="font-display text-xl font-semibold text-slate-900 mt-1.5">
                      Mechatronics &amp; Autonomous Systems Lab B2
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      Six articulated robotic workcells, digital storage oscilloscopes, and real-time
                      telemetry benches scheduled via the Department Resources dashboard.
                    </p>
                  </div>
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => handlePortalClick('resources')}
                      className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      Check live lab availability
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex-1 flex flex-col">
                  <div className="relative aspect-[16/10] w-full bg-slate-200">
                    <Image
                      src={auditoriumImg}
                      alt="Alderbrook Main Auditorium hosting an engineering symposium lecture"
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-slate-500">Central Pavilion · 260 Seats</p>
                    <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                      Main Symposium Auditorium
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5">
                      Home to weekly engineering colloquiums, industry keynotes, and department showcases.
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex-1 flex flex-col">
                  <div className="relative aspect-[16/10] w-full bg-slate-200">
                    <Image
                      src={commonsImg}
                      alt="Alderbrook Engineering Library and Innovation Commons study hall"
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-slate-500">Innovation Commons · Open until 01:00</p>
                    <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                      Engineering Library &amp; Study Pods
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5">
                      Collaborative capstone tables, acoustic glass pods, and technical archives.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 03: Live Interactive Campus Event Calendar Preview */}
        <section id="calendar" className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-emerald-700 mb-2">03. Campus Event Calendar</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Upcoming symposiums, workshops, and academic dates.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['All', 'Computer Science', 'Robotics & Mechatronics', 'Electrical Engineering'] as const).map(
                (dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setEventDeptFilter(dept)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      eventDeptFilter === dept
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
                )
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {filteredEvents.map((event) => {
              const isRsvped = currentUser ? event.rsvpUserIds.includes(currentUser.id) : false;
              return (
                <div
                  key={event.id}
                  className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors px-2 -mx-2 rounded-lg"
                >
                  <div className="flex items-start gap-6 min-w-0">
                    <div className="w-24 shrink-0">
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatDateReadable(event.date)}
                      </p>
                      <p className="font-mono text-xs text-slate-500 mt-0.5 tabular-nums">
                        {event.startTime}–{event.endTime}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        <span>{event.category}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{event.department}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{event.location}</span>
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                        {event.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2 max-w-2xl">
                        {event.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 md:pl-4">
                    <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {event.rsvpUserIds.length}/{event.capacity} seats
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(event)}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-800 border border-slate-300 hover:border-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {isRsvped ? 'RSVP Confirmed' : 'Details & RSVP'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => handlePortalClick('calendar')}
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              Open full month calendar in portal
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Section 04: Real-Time Public Campus Announcements */}
        <section id="notices" className="bg-slate-50 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-medium text-emerald-700 mb-2">04. Live Campus Notices</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Official announcements synced from department offices.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handlePortalClick('announcements')}
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                Open notification stream
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {publicAnnouncements.map((ann) => (
                <article
                  key={ann.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span
                        className={
                          ann.priority === 'urgent'
                            ? 'font-semibold text-red-700'
                            : ann.priority === 'academic'
                            ? 'font-semibold text-emerald-700'
                            : 'font-medium text-slate-600'
                        }
                      >
                        {ann.priority === 'urgent'
                          ? 'Urgent Notice'
                          : ann.priority === 'academic'
                          ? 'Academic Bulletin'
                          : 'Campus Notice'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ann.department}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(ann.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 mt-2">
                      {ann.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{ann.body}</p>
                  </div>
                  <p className="text-xs text-slate-500 mt-4 pt-4 border-t border-slate-100">
                    Issued by {ann.authorName}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold text-slate-900">
              Alderbrook Institute of Technology
            </p>
            <p className="text-xs text-slate-500 mt-1">
              400 Innovation Way, North Engineering Campus · Registrar &amp; Academic Operations
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <a href="#academics" className="hover:text-slate-900">
              Departments
            </a>
            <a href="#calendar" className="hover:text-slate-900">
              Event Calendar
            </a>
            <a href="#notices" className="hover:text-slate-900">
              Announcements
            </a>
            <button
              type="button"
              onClick={() => handlePortalClick()}
              className="text-emerald-700 hover:text-emerald-800 font-semibold"
            >
              Faculty &amp; Student Login
            </button>
          </div>
        </div>
      </footer>

      {/* Public Event Detail Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setSelectedEvent(null)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedEvent.category} · {selectedEvent.department}
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 mt-4 leading-relaxed">
              {selectedEvent.description}
            </p>

            <div className="mt-5 pt-5 border-t border-slate-200 space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="tabular-nums">{formatDateReadable(selectedEvent.date)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-mono text-xs tabular-nums">
                  {selectedEvent.startTime} – {selectedEvent.endTime}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{selectedEvent.location}</span>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between gap-4">
              <p className="text-xs text-slate-500 tabular-nums">
                {selectedEvent.rsvpUserIds.length} of {selectedEvent.capacity} seats reserved · Host:{' '}
                {selectedEvent.organizerName}
              </p>
              <button
                type="button"
                onClick={() => handleRsvpFromPublic(selectedEvent)}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {currentUser
                  ? selectedEvent.rsvpUserIds.includes(currentUser.id)
                    ? 'Cancel RSVP'
                    : 'Reserve Seat'
                  : 'Sign In to RSVP'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
