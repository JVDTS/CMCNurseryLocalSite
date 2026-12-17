import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { getConsent, setConsent, onOpenCookieSettings } from '@/lib/cookieConsent';

export default function CookieBanner() {
  const [location] = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getConsent() === null);
    return onOpenCookieSettings(() => setVisible(true));
  }, []);

  if (!visible || location.startsWith('/admin')) return null;

  const choose = (choice: 'granted' | 'denied') => {
    setConsent(choice);
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="fixed bottom-0 inset-x-0 z-[100] bg-white border-t border-gray-200 shadow-[0_-4px_16px_rgba(0,0,0,0.1)] p-4"
    >
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center gap-4">
        <p className="text-sm text-gray-700 flex-1">
          We use cookies to understand how visitors use our website so we can improve it. Analytics cookies are only
          set if you accept. See our{' '}
          <Link href="/parent-info/policies#cookie-policy" className="underline text-primary">
            Cookie Policy
          </Link>
          .
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => choose('denied')}>
            Reject
          </Button>
          <Button onClick={() => choose('granted')}>Accept</Button>
        </div>
      </div>
    </div>
  );
}
