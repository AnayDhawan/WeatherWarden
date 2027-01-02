"use client";

import { useEffect, useState } from "react";
import { newestDataDate, offlineMessage } from "./dataAge";
import "./pwa.css";

/**
 * Loaded once the page is idle (see AnalyticsLazy). Registers the service worker in production, and shows a banner while the
 * browser has no connection, with the age of the newest data on the page. No push and no background work.
 */
export default function Pwa() {
  const [offline, setOffline] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Saving pages for offline use is optional. A refusal must not affect the page.
      });
    }
    const update = () => {
      setOffline(!navigator.onLine);
      setMessage(offlineMessage(newestDataDate(document), Date.now()));
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    // The age moves on while the banner is up.
    const tick = window.setInterval(() => {
      if (!navigator.onLine) update();
    }, 60_000);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.clearInterval(tick);
    };
  }, []);

  if (!offline) return null;
  return (
    <div className="ww-offline" role="status" data-testid="offline-banner">
      <p>{message}</p>
    </div>
  );
}
