'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Bell, CheckCircle2, Info, X } from 'lucide-react';
import { useCampus, type ToastNotice } from '@/lib/campus-store';

interface NotificationToastProps {
  onSelectAnnouncement?: (announcementId: string) => void;
}

export function NotificationToast({ onSelectAnnouncement }: NotificationToastProps) {
  const { liveToasts, dismissToast } = useCampus();

  const renderIcon = (priority: ToastNotice['priority']) => {
    if (priority === 'urgent' || priority === 'error') {
      return <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />;
    }
    if (priority === 'success') {
      return <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />;
    }
    if (priority === 'academic') {
      return <Bell className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />;
    }
    return <Info className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />;
  };

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {liveToasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto bg-white border border-slate-200 rounded-xl shadow-lg p-4 flex items-start gap-3"
          >
            {renderIcon(toast.priority)}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900 leading-snug truncate">
                  {toast.title}
                </p>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {toast.subtitle}
              </p>
              {toast.announcementId && onSelectAnnouncement && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectAnnouncement(toast.announcementId!);
                    dismissToast(toast.id);
                  }}
                  className="mt-2 text-xs font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-4 whitespace-nowrap"
                >
                  Open announcement
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
