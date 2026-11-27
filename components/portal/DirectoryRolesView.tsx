'use client';

import React, { useMemo, useState } from 'react';
import { Search, Shield } from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import type { UserRole } from '@/lib/campus-types';

export function DirectoryRolesView() {
  const { db, currentUser, updateUserRole, getStudentAttendanceSummary } = useCampus();
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUsers = useMemo(() => {
    if (!db) return [];
    const q = searchQuery.trim().toLowerCase();
    return db.users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.campusId.toLowerCase().includes(q) &&
        !u.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db, roleFilter, searchQuery]);

  if (!db || !currentUser) return null;

  const canManageRoles = currentUser.role === 'staff';

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <p className="text-xs font-medium text-emerald-700">
          Campus Accounts &amp; Role Permissions
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
          Directory &amp; Access Control
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Browse verified students, faculty, and administrative staff across departments.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'All Accounts' },
              { id: 'faculty', label: 'Faculty' },
              { id: 'staff', label: 'Staff' },
              { id: 'student', label: 'Students' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                roleFilter === tab.id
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
            placeholder="Search name, ID, or email..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Member</th>
                <th className="py-3 px-4">Campus ID</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-6 text-right">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUsers.map((u) => {
                const attendance =
                  u.role === 'student' ? getStudentAttendanceSummary(u.id) : null;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{u.campusId}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">{u.department}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      {attendance ? (
                        <span
                          className={
                            attendance.atRisk
                              ? 'font-semibold text-amber-700'
                              : 'font-semibold text-emerald-700'
                          }
                        >
                          {attendance.overallPercentage}%
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      {canManageRoles && u.id !== currentUser.id ? (
                        <select
                          aria-label={`Change role for ${u.name}`}
                          value={u.role}
                          onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                          className="text-xs font-semibold capitalize border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800"
                        >
                          <option value="student">Student</option>
                          <option value="faculty">Faculty</option>
                          <option value="staff">Staff</option>
                        </select>
                      ) : (
                        <span className="text-xs font-semibold capitalize text-slate-700 inline-flex items-center gap-1">
                          {u.role !== 'student' && <Shield className="h-3.5 w-3.5 text-emerald-600" />}
                          {u.role}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
