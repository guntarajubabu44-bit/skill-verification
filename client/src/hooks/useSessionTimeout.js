import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

// Default session timeout: 15 minutes (900s), warning at 2 minutes (120s) remaining
const DEFAULT_TIMEOUT_MS = 15 * 60 * 1000;
const DEFAULT_WARNING_MS = 2 * 60 * 1000;

export const useSessionTimeout = ({
  timeoutMs = DEFAULT_TIMEOUT_MS,
  warningMs = DEFAULT_WARNING_MS,
  enabled = true,
} = {}) => {
  const { isAuthenticated, logout } = useAuth();
  const [showWarning, setShowWarning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(Math.floor(warningMs / 1000));
  const lastActivityRef = useRef(Date.now());

  const resetActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
  }, []);

  const extendSession = useCallback(() => {
    resetActivity();
    // Dispatch a custom event or ping server keepalive if needed
    window.dispatchEvent(new CustomEvent('aarogya-session-extended'));
  }, [resetActivity]);

  useEffect(() => {
    if (!isAuthenticated || !enabled) {
      setShowWarning(false);
      return;
    }

    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    const handleUserActivity = () => {
      // Only reset activity if warning is NOT active; once warning is active, user must click 'Extend'
      if (!showWarning) {
        lastActivityRef.current = Date.now();
      }
    };

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleUserActivity, { passive: true });
    });

    const intervalId = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const timeLeft = timeoutMs - elapsed;

      if (timeLeft <= 0) {
        setShowWarning(false);
        logout();
      } else if (timeLeft <= warningMs) {
        setShowWarning(true);
        setSecondsRemaining(Math.max(1, Math.ceil(timeLeft / 1000)));
      } else {
        setShowWarning(false);
      }
    }, 1000);

    return () => {
      clearInterval(intervalId);
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleUserActivity);
      });
    };
  }, [isAuthenticated, enabled, timeoutMs, warningMs, logout, showWarning]);

  return {
    showWarning,
    secondsRemaining,
    extendSession,
    logout,
  };
};

export default useSessionTimeout;
