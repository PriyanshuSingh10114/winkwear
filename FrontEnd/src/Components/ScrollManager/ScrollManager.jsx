import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const SCROLL_STORE_KEY = "ww_scroll_positions_v1";
const scrollPositions = new Map();

// Hydrate saved scroll positions for the current tab session
try {
  const saved = sessionStorage.getItem(SCROLL_STORE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === "object") {
      Object.entries(parsed).forEach(([k, v]) => {
        if (typeof v === "number" && Number.isFinite(v)) {
          scrollPositions.set(k, v);
        }
      });
    }
  }
} catch {
  // Ignore sessionStorage restrictions
}

const persistPositions = () => {
  try {
    const entries = [...scrollPositions.entries()].slice(-50);
    sessionStorage.setItem(SCROLL_STORE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
};

const ScrollManager = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const currentKeyRef = useRef(location.key);
  const prevPathnameRef = useRef(location.pathname);

  // Use manual history scroll restoration so SPA transitions never fight the browser
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Track current scroll position under active history entry key
  useEffect(() => {
    currentKeyRef.current = location.key;

    let rafId = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        scrollPositions.set(currentKeyRef.current, window.scrollY);
        rafId = null;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
      persistPositions();
    };
  }, [location.key]);

  // Apply scroll behavior on route change (avoiding resets for search/filter-only changes on same path)
  useEffect(() => {
    const pathChanged = prevPathnameRef.current !== location.pathname;
    prevPathnameRef.current = location.pathname;

    // Preserve scroll when only query params change (e.g., filters)
    if (!pathChanged && navigationType !== "POP" && !location.hash) {
      return;
    }

    if (location.hash) {
      const targetId = location.hash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "instant", block: "start" });
        return;
      }
    }

    if (navigationType === "POP") {
      const savedY = scrollPositions.get(location.key) ?? 0;
      let cancelled = false;
      let attempts = 0;

      const cancelRestore = () => {
        cancelled = true;
      };
      window.addEventListener("wheel", cancelRestore, { once: true, passive: true });
      window.addEventListener("touchstart", cancelRestore, { once: true, passive: true });

      const restore = () => {
        if (cancelled) return;
        window.scrollTo({ top: savedY, left: 0, behavior: "instant" });
        attempts += 1;
        // Retry briefly while lazy-loaded route content & images expand page height
        if (Math.abs(window.scrollY - savedY) > 4 && attempts < 12) {
          window.setTimeout(() => window.requestAnimationFrame(restore), 45);
        }
      };

      window.requestAnimationFrame(restore);
      return () => {
        cancelled = true;
        window.removeEventListener("wheel", cancelRestore);
        window.removeEventListener("touchstart", cancelRestore);
      };
    }

    // PUSH / REPLACE navigation: immediately scroll to top, plus one post-paint guard for lazy routes
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const rafId = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    });
    const timerId = window.setTimeout(() => {
      if (window.scrollY > 0 && pathChanged) {
        // Only force-correct immediately after route transition if content mounted late
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }
    }, 80);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [location.pathname, location.key, location.hash, navigationType]);

  return null;
};

export default ScrollManager;
