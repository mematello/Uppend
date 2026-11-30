"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';

export function CookieConsentBanner() {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // Check if user has already dismissed the banner
    const hasConsented = localStorage.getItem('uppend_cookie_consent');
    if (!hasConsented) {
      setShowBanner(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('uppend_cookie_consent', 'true');
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <aside
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-40 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:max-w-[560px]"
    >
      <div className="bg-card border-t border-hairline sm:border sm:rounded-ledger pb-[env(safe-area-inset-bottom)]">
        <p className="px-5 py-3.5 border-b border-hairline font-label text-xs uppercase tracking-wider text-muted-ink">
          Essential Cookies Only
        </p>
        <div className="px-5 py-4 flex flex-row items-center justify-between gap-4">
          <div className="text-sm text-muted-ink min-w-0">
            <p className="hidden sm:block">
              We only use essential cookies to keep you logged in and local storage to save your UI preferences. 
              We do not use tracking or marketing cookies. Learn more in our{' '}
              <Link href="/privacy" className="link-ink">
                Privacy Policy
              </Link>.
            </p>
            <p className="sm:hidden">
              We use essential cookies for auth and preferences. No tracking. See our{' '}
              <Link href="/privacy" className="link-ink">
                Privacy Policy
              </Link>.
            </p>
          </div>
          <button
            onClick={handleDismiss}
            type="button"
            className="btn-primary rounded-ledger min-h-[44px] min-w-[44px] px-4 text-sm font-medium whitespace-nowrap shrink-0 focus-ink"
          >
            Understood
          </button>
        </div>
      </div>
    </aside>
  );
}
