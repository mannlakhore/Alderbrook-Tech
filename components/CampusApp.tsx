'use client';

import React, { useState } from 'react';
import { CampusProvider, useCampus } from '@/lib/campus-store';
import { PublicCollegeSite } from './PublicCollegeSite';
import { PortalWorkspace, type PortalTabId } from './PortalWorkspace';
import { AuthModal } from './AuthModal';
import { NotificationToast } from './NotificationToast';

function CampusAppInner() {
  const { isReady, currentUser, markAnnouncementRead } = useCampus();
  const [surface, setSurface] = useState<'public' | 'portal'>('public');
  const [activeTab, setActiveTab] = useState<PortalTabId>('overview');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingTab, setPendingTab] = useState<PortalTabId>('overview');

  if (!isReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-lg font-semibold text-slate-900">
            Alderbrook Institute of Technology
          </p>
          <p className="text-xs text-slate-500">Loading campus workspace...</p>
        </div>
      </div>
    );
  }

  const handleEnterPortal = (tab?: string) => {
    const resolvedTab = (tab as PortalTabId) || 'overview';
    if (currentUser) {
      setActiveTab(resolvedTab);
      setSurface('portal');
    } else {
      setPendingTab(resolvedTab);
      setAuthModalOpen(true);
    }
  };

  const handleAuthSuccess = () => {
    setAuthModalOpen(false);
    setActiveTab(pendingTab);
    setSurface('portal');
  };

  const handleToastAnnouncementClick = (announcementId: string) => {
    markAnnouncementRead(announcementId);
    if (currentUser) {
      setActiveTab('announcements');
      setSurface('portal');
    } else {
      setPendingTab('announcements');
      setAuthModalOpen(true);
    }
  };

  return (
    <>
      {surface === 'portal' && currentUser ? (
        <PortalWorkspace
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          onBackToPublic={() => setSurface('public')}
        />
      ) : (
        <PublicCollegeSite
          onOpenAuth={() => {
            setPendingTab('overview');
            setAuthModalOpen(true);
          }}
          onEnterPortal={handleEnterPortal}
        />
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <NotificationToast onSelectAnnouncement={handleToastAnnouncementClick} />
    </>
  );
}

export function CampusApp() {
  return (
    <CampusProvider>
      <CampusAppInner />
    </CampusProvider>
  );
}
