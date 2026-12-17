import { useEffect } from 'react';
import { useLocation } from 'wouter';

const GA_MEASUREMENT_ID = 'G-99RT8NH40P';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

// Sends a page_view to Google Analytics on every client-side route change (admin pages excluded)
export default function AnalyticsTracker() {
  const [location] = useLocation();

  useEffect(() => {
    if (location.startsWith('/admin')) return;
    window.gtag?.('event', 'page_view', {
      page_path: location,
      page_location: window.location.href,
      page_title: document.title,
      send_to: GA_MEASUREMENT_ID,
    });
  }, [location]);

  return null;
}
