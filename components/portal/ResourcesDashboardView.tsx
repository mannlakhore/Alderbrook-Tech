'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Plus,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import type {
  DepartmentName,
  DepartmentResource,
  ResourceCategory,
  ResourceStatus,
} from '@/lib/campus-types';

const CATEGORIES: Array<ResourceCategory | 'All'> = [
  'All',
  'Lab',
  'Hall',
  'Equipment',
  'Compute',
];

const DEPARTMENTS: DepartmentName[] = [
  'Computer Science',
  'Robotics & Mechatronics',
  'Electrical Engineering',
  'Civil & Systems',
  'Campus Operations',
];

export function ResourcesDashboardView() {
  const {
    db,
    currentUser,
    effectiveRole,
    createResource,
    updateResourceStatus,
    createBooking,
    updateBookingStatus,
  } = useCampus();

  const isStaffOrFaculty = effectiveRole === 'faculty' || effectiveRole === 'staff';
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingResource, setBookingResource] = useState<DepartmentResource | null>(null);
  const [showAddResource, setShowAddResource] = useState(false);

  // Booking form state
  const [bookingDate, setBookingDate] = useState('2026-12-01');
  const [bookingStart, setBookingStart] = useState('14:00');
  const [bookingEnd, setBookingEnd] = useState('16:00');
  const [bookingPurpose, setBookingPurpose] = useState('');
  const [bookingError, setBookingError] = useState<string | null>(null);

  // New resource form state
  const [resName, setResName] = useState('');
  const [resCode, setResCode] = useState('');
  const [resCategory, setResCategory] = useState<ResourceCategory>('Lab');
  const [resDept, setResDept] = useState<DepartmentName>('Computer Science');
  const [resLocation, setResLocation] = useState('');
  const [resCapacity, setResCapacity] = useState(20);
  const [resSpecs, setResSpecs] = useState('');
  const [resError, setResError] = useState<string | null>(null);

  const filteredResources = useMemo(() => {
    if (!db) return [];
    const q = searchQuery.trim().toLowerCase();
    return db.resources.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.code.toLowerCase().includes(q) &&
        !r.department.toLowerCase().includes(q) &&
        !r.location.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db, categoryFilter, searchQuery]);

  const visibleBookings = useMemo(() => {
    if (!db || !currentUser) return [];
    if (isStaffOrFaculty) return db.bookings;
    return db.bookings.filter((b) => b.requesterId === currentUser.id);
  }, [db, currentUser, isStaffOrFaculty]);

  if (!db || !currentUser) return null;

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingResource) return;
    setBookingError(null);
    const res = createBooking({
      resourceId: bookingResource.id,
      date: bookingDate,
      startTime: bookingStart,
      endTime: bookingEnd,
      purpose: bookingPurpose,
    });
    if (!res.ok) {
      setBookingError(res.error ?? 'Could not submit reservation.');
      return;
    }
    setBookingPurpose('');
    setBookingResource(null);
  };

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    setResError(null);
    const res = createResource({
      name: resName,
      code: resCode,
      category: resCategory,
      department: resDept,
      location: resLocation,
      capacity: resCapacity,
      specs: resSpecs,
    });
    if (!res.ok) {
      setResError(res.error ?? 'Could not add resource.');
      return;
    }
    setResName('');
    setResCode('');
    setResLocation('');
    setResSpecs('');
    setShowAddResource(false);
  };

  const availableCount = db.resources.filter((r) => r.status === 'Available').length;
  const inUseCount = db.resources.filter((r) => r.status === 'In Use').length;
  const maintenanceCount = db.resources.filter((r) => r.status === 'Maintenance').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Department Facilities &amp; Equipment
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Department Resources
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track live availability of labs, auditoriums, compute nodes, and hardware benches.
          </p>
        </div>

        {isStaffOrFaculty && (
          <button
            type="button"
            onClick={() => setShowAddResource(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Add Resource
          </button>
        )}
      </div>

      {/* Availability Summary Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Available Now</p>
          <p className="font-mono text-2xl font-semibold text-emerald-700 mt-1 tabular-nums">
            {availableCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Currently In Use</p>
          <p className="font-mono text-2xl font-semibold text-amber-700 mt-1 tabular-nums">
            {inUseCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Scheduled Maintenance</p>
          <p className="font-mono text-2xl font-semibold text-slate-700 mt-1 tabular-nums">
            {maintenanceCount}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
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
            placeholder="Search labs or asset code..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Resource Inventory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Facility / Asset</th>
                <th className="py-3 px-4">Location &amp; Specs</th>
                <th className="py-3 px-4 text-right">Capacity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredResources.map((res) => (
                <tr key={res.id} className="hover:bg-slate-50/60">
                  <td className="py-4 px-6 align-top">
                    <p className="font-mono text-xs text-slate-500">
                      {res.code} · {res.category}
                    </p>
                    <p className="font-semibold text-slate-900 mt-0.5">{res.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{res.department}</p>
                  </td>
                  <td className="py-4 px-4 align-top max-w-xs">
                    <p className="text-xs font-medium text-slate-800">{res.location}</p>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{res.specs}</p>
                  </td>
                  <td className="py-4 px-4 align-top text-right font-mono text-xs text-slate-700 tabular-nums">
                    {res.capacity}
                  </td>
                  <td className="py-4 px-4 align-top">
                    {isStaffOrFaculty ? (
                      <select
                        aria-label={`Change status for ${res.name}`}
                        value={res.status}
                        onChange={(e) =>
                          updateResourceStatus(res.id, e.target.value as ResourceStatus)
                        }
                        className={`text-xs font-semibold border rounded-md px-2 py-1 bg-white ${
                          res.status === 'Available'
                            ? 'text-emerald-700 border-emerald-200'
                            : res.status === 'In Use'
                            ? 'text-amber-700 border-amber-200'
                            : 'text-red-700 border-red-200'
                        }`}
                      >
                        <option value="Available">Available</option>
                        <option value="In Use">In Use</option>
                        <option value="Maintenance">Maintenance</option>
                      </select>
                    ) : (
                      <span
                        className={`text-xs font-semibold ${
                          res.status === 'Available'
                            ? 'text-emerald-700'
                            : res.status === 'In Use'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {res.status}
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 align-top text-right">
                    <button
                      type="button"
                      disabled={res.status === 'Maintenance'}
                      onClick={() => {
                        setBookingError(null);
                        setBookingResource(res);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-emerald-700 border border-emerald-600/40 hover:bg-emerald-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Reserve
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Booking Queue & Reservations */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {isStaffOrFaculty ? 'Department Reservation Queue' : 'My Resource Reservations'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isStaffOrFaculty
              ? 'Approve or decline student lab requests and inspect confirmed allocations.'
              : 'Track approval status for your lab, equipment, and study pod bookings.'}
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {visibleBookings.length === 0 ? (
            <div className="py-10 text-center px-4">
              <Wrench className="h-6 w-6 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-700 mt-2">No reservations yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Select any available lab or equipment kit above to request a booking slot.
              </p>
            </div>
          ) : (
            visibleBookings.map((bk) => (
              <div
                key={bk.id}
                className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {bk.date} · {bk.startTime}–{bk.endTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{bk.requesterName}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold capitalize ${
                        bk.status === 'approved'
                          ? 'text-emerald-700'
                          : bk.status === 'pending'
                          ? 'text-amber-700'
                          : bk.status === 'declined'
                          ? 'text-red-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {bk.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{bk.resourceName}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{bk.purpose}</p>
                </div>

                {isStaffOrFaculty && bk.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateBookingStatus(bk.id, 'approved')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBookingStatus(bk.id, 'declined')}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 hover:border-red-600 hover:text-red-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Reserve Resource Modal */}
      {bookingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            onClick={() => setBookingResource(null)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <p className="font-mono text-xs text-slate-500">{bookingResource.code}</p>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Reserve {bookingResource.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBookingResource(null)}
                aria-label="Close booking dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitBooking} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={bookingStart}
                    onChange={(e) => setBookingStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={bookingEnd}
                    onChange={(e) => setBookingEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Academic Purpose / Course
                </label>
                <textarea
                  rows={3}
                  required
                  value={bookingPurpose}
                  onChange={(e) => setBookingPurpose(e.target.value)}
                  placeholder="Describe experiment, course code, or group size..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {bookingError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {bookingError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingResource(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {isStaffOrFaculty ? 'Confirm Booking' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Resource Modal */}
      {showAddResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            onClick={() => setShowAddResource(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Register Department Resource
              </h2>
              <button
                type="button"
                onClick={() => setShowAddResource(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddResource} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Resource Name
                  </label>
                  <input
                    type="text"
                    required
                    value={resName}
                    onChange={(e) => setResName(e.target.value)}
                    placeholder="e.g. Embedded Systems Lab C1"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Code</label>
                  <input
                    type="text"
                    required
                    value={resCode}
                    onChange={(e) => setResCode(e.target.value)}
                    placeholder="LAB-CS-C1"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={resCategory}
                    onChange={(e) => setResCategory(e.target.value as ResourceCategory)}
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
                    value={resDept}
                    onChange={(e) => setResDept(e.target.value as DepartmentName)}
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
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    required
                    value={resLocation}
                    onChange={(e) => setResLocation(e.target.value)}
                    placeholder="Wing C, Room 210"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={resCapacity}
                    onChange={(e) => setResCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Technical Specifications
                </label>
                <input
                  type="text"
                  value={resSpecs}
                  onChange={(e) => setResSpecs(e.target.value)}
                  placeholder="Equipment list, software stack, or seating config"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {resError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {resError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddResource(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  Save Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
