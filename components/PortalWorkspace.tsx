'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  CalendarClock,
  CheckCheck,
  Eye,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  QrCode,
  Users,
  X,
} from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import { OverviewView } from './portal/OverviewView';
import { AttendanceTrackerView } from './portal/AttendanceTrackerView';
import { EventCalendarView } from './portal/EventCalendarView';
import { AnnouncementsView } from './portal/AnnouncementsView';
import { ResourcesDashboardView } from './portal/ResourcesDashboardView';
import { SchedulesView } from './portal/SchedulesView';
import { DirectoryRolesView } from './portal/DirectoryRolesView';

export type PortalTabId =
  | 'overview'
  | 'attendance'
  | 'calendar'
  | 'announcements'
  | 'resources'
  | 'schedules'
  | 'directory';

interface PortalWorkspaceProps {
  activeTab: PortalTabId;
  onChangeTab: (tab: PortalTabId) => void;
  onBackToPublic: () => void;
}

const NAV_ITEMS: Array<{
  id: PortalTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  staffOnly?: boolean;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'attendance', label: 'Attendance Tracker', icon: QrCode },
  { id: 'calendar', label: 'Event Calendar', icon: Calendar },
  { id: 'announcements', label: 'Announcements', icon: Bell },
  { id: 'resources', label: 'Department Resources', icon: Layers },
  { id: 'schedules', label: 'Academic Schedules', icon: CalendarClock },
  { id: 'directory', label: 'Directory & Roles', icon: Users, staffOnly: true },
];

export function PortalWorkspace({
  activeTab,
  onChangeTab,
  onBackToPublic,
}: PortalWorkspaceProps) {
  const {
    db,
    currentUser,
    effectiveRole,
    previewAsStudent,
    setPreviewAsStudent,
    unreadAnnouncementsCount,
    markAnnouncementRead,
    markAllAnnouncementsRead,
    signOut,
  } = useCampus();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);

  if (!db || !currentUser) return null;

  const isStaffOrFacultyActual = currentUser.role === 'faculty' || currentUser.role === 'staff';
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.staffOnly || effectiveRole === 'faculty' || effectiveRole === 'staff'
  );

  const activeNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Overview';

  const readSet = new Set(db.readAnnouncementsByUser[currentUser.id] ?? []);

  const handleSelectNav = (tab: PortalTabId) => {
    onChangeTab(tab);
    setMobileSidebarOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToPublic}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap"
        >
          Alderbrook Tech
        </button>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Portal sections">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'announcements' && unreadAnnouncementsCount > 0 && (
                <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums shrink-0">
                  {unreadAnnouncementsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Role Preview Switcher for Faculty/Staff */}
      {isStaffOrFacultyActual && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70">
          <button
            type="button"
            onClick={() => {
              const next = !previewAsStudent;
              setPreviewAsStudent(next);
              if (next && activeTab === 'directory') {
                onChangeTab('overview');
              }
            }}
            className={`w-full px-3 py-2 text-xs font-semibold rounded-lg border transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
              previewAsStudent
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-900'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            {previewAsStudent ? 'Exit Student Preview' : 'Preview Student View'}
          </button>
        </div>
      )}

      {/* Account Footer */}
      <div className="p-4 border-t border-slate-200 space-y-3">
        <div>
          <p className="text-sm font-semibold text-slate-900 truncate">{currentUser.name}</p>
          <p className="text-xs text-slate-500 capitalize truncate">
            {effectiveRole} · {currentUser.department}
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onBackToPublic}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Campus Site
          </button>
          <button
            type="button"
            onClick={() => {
              signOut();
              onBackToPublic();
            }}
            className="text-xs font-medium text-slate-600 hover:text-red-700 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Fixed Desktop Sidebar (260px) */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/50"
          />
          <div className="relative z-10 w-[260px] max-w-[85vw] h-full">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Breadcrumb Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Alderbrook Portal
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {previewAsStudent && (
              <span className="text-xs font-semibold text-amber-700 hidden sm:inline whitespace-nowrap">
                Student Preview Active
              </span>
            )}
            <button
              type="button"
              onClick={() => setNotifDrawerOpen(true)}
              aria-label="Open campus notifications"
              className="relative px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:border-slate-400 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Bell className="h-4 w-4 text-slate-600" />
              <span className="hidden sm:inline">Notifications</span>
              {unreadAnnouncementsCount > 0 && (
                <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                  {unreadAnnouncementsCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8">
          {activeTab === 'overview' && (
            <OverviewView onNavigate={(tab) => onChangeTab(tab as PortalTabId)} />
          )}
          {activeTab === 'attendance' && <AttendanceTrackerView />}
          {activeTab === 'calendar' && <EventCalendarView />}
          {activeTab === 'announcements' && <AnnouncementsView />}
          {activeTab === 'resources' && <ResourcesDashboardView />}
          {activeTab === 'schedules' && <SchedulesView />}
          {activeTab === 'directory' && <DirectoryRolesView />}
        </main>
      </div>

      {/* Real-Time Notification Slide-Over Drawer */}
      {notifDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div
            onClick={() => setNotifDrawerOpen(false)}
            className="fixed inset-0 bg-slate-900/40"
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full border-l border-slate-200 shadow-xl flex flex-col">
            <div className="px-5 h-16 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Live Campus Notifications
                </h2>
                <p className="text-xs text-slate-500">
                  {unreadAnnouncementsCount} unread announcements
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {unreadAnnouncementsCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAnnouncementsRead}
                    className="p-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-lg inline-flex items-center gap-1"
                    title="Mark all as read"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifDrawerOpen(false)}
                  aria-label="Close notifications"
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {db.announcements.map((ann) => {
                const unread = !readSet.has(ann.id);
                return (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => {
                      markAnnouncementRead(ann.id);
                      onChangeTab('announcements');
                      setNotifDrawerOpen(false);
                    }}
                    className={`w-full text-left p-5 transition-colors hover:bg-slate-50 ${
                      unread ? 'bg-emerald-50/30' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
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
                          ? 'Urgent'
                          : ann.priority === 'academic'
                          ? 'Academic'
                          : 'Notice'}{' '}
                        · {ann.department}
                      </span>
                      {unread && <span className="font-semibold text-emerald-700">New</span>}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1">{ann.title}</p>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ann.body}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
