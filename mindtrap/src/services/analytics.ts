export type EventName =
  | 'app_open' | 'onboarding_completed' | 'first_challenge_started' | 'first_session_completed'
  | 'mode_selected' | 'challenge_started' | 'challenge_completed' | 'challenge_failed'
  | 'session_completed' | 'replay_tapped' | 'daily_challenge_started' | 'daily_challenge_completed'
  | 'share_tapped' | 'app_backgrounded' | 'error';

export interface AnalyticsSink {
  send(name: EventName, props?: Record<string, string | number | boolean>): void;
}

/** Default sink drops everything: no data is collected or transmitted. */
let sink: AnalyticsSink = { send: () => {} };

export const setAnalyticsSink = (next: AnalyticsSink): void => {
  sink = next;
};

export function track(name: EventName, props?: Record<string, string | number | boolean>): void {
  try {
    sink.send(name, props);
  } catch { /* analytics must never break play */ }
}
