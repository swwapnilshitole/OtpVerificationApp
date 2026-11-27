import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export interface UseOtpTimerResult {
  /** Seconds remaining before resend is allowed. Reaches 0 when expired. */
  secondsLeft: number;
  /** True while the countdown is still running (secondsLeft > 0). */
  isActive: boolean;
  /** Restarts the countdown from `durationSeconds`. */
  restart: () => void;
}

/**
 * 60-second (by default) resend countdown.
 *
 * We deliberately don't just decrement a counter every second with
 * `setInterval`, because JS timers are throttled/paused while the app is
 * backgrounded (e.g. the user switches to their SMS app to read the code).
 * That would make the countdown drift and under-report the actual wait.
 *
 * Instead we store a fixed `expiresAt` timestamp and always derive
 * `secondsLeft` from `expiresAt - Date.now()`. The interval is just a ticker
 * that forces a re-render; an `AppState` listener re-syncs immediately when
 * the app comes back to the foreground so the displayed value is always
 * correct, regardless of how long the app was backgrounded.
 */
export function useOtpTimer(durationSeconds: number = 60): UseOtpTimerResult {
  const computeSecondsLeft = (expiresAt: number) =>
    Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));

  const expiresAtRef = useRef(Date.now() + durationSeconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    computeSecondsLeft(expiresAtRef.current),
  );

  const sync = useCallback(() => {
    setSecondsLeft(computeSecondsLeft(expiresAtRef.current));
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return undefined;
    }

    const intervalId = setInterval(sync, 1000);
    return () => clearInterval(intervalId);
  }, [secondsLeft, sync]);

  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        // Re-sync immediately on foreground: the interval above may have
        // been suspended while backgrounded, so the next tick alone isn't
        // guaranteed to be accurate right away.
        sync();
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );
    return () => subscription.remove();
  }, [sync]);

  const restart = useCallback(() => {
    expiresAtRef.current = Date.now() + durationSeconds * 1000;
    sync();
  }, [durationSeconds, sync]);

  return {
    secondsLeft,
    isActive: secondsLeft > 0,
    restart,
  };
}
