'use client';

import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, Megaphone, Search, Send, X } from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import type { AnnouncementPriority, DepartmentName } from '@/lib/campus-types';

const DEPT_OPTIONS: Array<DepartmentName | 'All Departments'> = [
  'All Departments',
  'Computer Science',
  'Robotics & Mechatronics',
  'Electrical Engineering',
  'Civil & Systems',
  'Campus Operations',
];

export function AnnouncementsView() {
  const {
    db,
    currentUser,
    effectiveRole,
    unreadAnnouncementsCount,
    publishAnnouncement,
    markAnnouncementRead,
    markAllAnnouncementsRead,
  } = useCampus();

  const isStaffOrFaculty = effectiveRole === 'faculty' || effectiveRole === 'staff';
  const [priorityFilter, setPriorityFilter] = useState<AnnouncementPriority | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer form
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('academic');
  const [department, setDepartment] = useState<DepartmentName | 'All Departments'>('All Departments');
  const [isPublic, setIsPublic] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const readIds = useMemo(() => {
    if (!db || !currentUser) return new Set<string>();
    return new Set(db.readAnnouncementsByUser[currentUser.id] ?? []);
  }, [db, currentUser]);

  const filteredAnnouncements = useMemo(() => {
    if (!db) return [];
    const q = searchQuery.trim().toLowerCase();
    return db.announcements.filter((ann) => {
      if (priorityFilter !== 'all' && ann.priority !== priorityFilter) return false;
      if (
        q &&
        !ann.title.toLowerCase().includes(q) &&
        !ann.body.toLowerCase().includes(q) &&
        !ann.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db, priorityFilter, searchQuery]);

  if (!db || !currentUser) return null;

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = publishAnnouncement({
      title,
      body,
      priority,
      department,
      isPublic,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to publish announcement.');
      return;
    }
    setTitle('');
    setBody('');
    setComposerOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Real-Time Campus Notification Stream
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Campus Announcements
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Official bulletins sync immediately across portal sessions and public notices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {unreadAnnouncementsCount > 0 && (
            <button
              type="button"
              onClick={markAllAnnouncementsRead}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:border-slate-900 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read ({unreadAnnouncementsCount})
            </button>
          )}
          {isStaffOrFaculty && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Megaphone className="h-4 w-4" />
              Broadcast Announcement
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'All Notices' },
              { id: 'urgent', label: 'Urgent' },
              { id: 'academic', label: 'Academic' },
              { id: 'normal', label: 'General' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPriorityFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                priorityFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter notices..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Feed */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {filteredAnnouncements.length === 0 ? (
          <div className="py-12 text-center px-4">
            <Bell className="h-6 w-6 text-slate-400 mx-auto" />
            <p className="text-sm font-medium text-slate-700 mt-2">
              No announcements match your filter.
            </p>
          </div>
        ) : (
          filteredAnnouncements.map((ann) => {
            const isUnread = !readIds.has(ann.id);
            return (
              <article
                key={ann.id}
                onClick={() => isUnread && markAnnouncementRead(ann.id)}
                className={`p-6 transition-colors ${
                  isUnread ? 'bg-emerald-50/30 hover:bg-emerald-50/50 cursor-pointer' : 'bg-white'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span
                      className={
                        ann.priority === 'urgent'
                          ? 'font-semibold text-red-700'
                          : ann.priority === 'academic'
                          ? 'font-semibold text-emerald-700'
                          : 'font-medium text-slate-700'
                      }
                    >
                      {ann.priority === 'urgent'
                        ? 'Urgent Alert'
                        : ann.priority === 'academic'
                        ? 'Academic Bulletin'
                        : 'General Notice'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ann.department}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ann.isPublic ? 'Public & Portal' : 'Portal Only'}</span>
                    {isUnread && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-700">Unread</span>
                      </>
                    )}
                  </div>
                  <time className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                    {new Date(ann.createdAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </div>

                <h2 className="font-display text-lg font-semibold text-slate-900 mt-2">
                  {ann.title}
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-3xl">{ann.body}</p>

                <div className="mt-4 flex items-center justify-between gap-4 text-xs text-slate-500">
                  <span>
                    Published by {ann.authorName} ({ann.authorRole})
                  </span>
                  {isUnread && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markAnnouncementRead(ann.id);
                      }}
                      className="font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Broadcast Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            onClick={() => setComposerOpen(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Broadcast Campus Announcement
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Delivers an instant notification toast to active portal sessions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close broadcast modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Headline</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lab Safety Briefing Rescheduled to 15:00"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="normal">General Notice</option>
                    <option value="academic">Academic Bulletin</option>
                    <option value="urgent">Urgent Alert</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Audience
                  </label>
                  <select
                    value={department}
                    onChange={(e) =>
                      setDepartment(e.target.value as DepartmentName | 'All Departments')
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {DEPT_OPTIONS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write clear instructions, room numbers, and deadlines..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                <span>Also display on the public college website homepage</span>
              </label>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  Publish Live
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
