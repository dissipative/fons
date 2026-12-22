import { useEffect, useState } from "preact/hooks";

const NOTICE_TIME_MS = 4000;

/** Shows a message for four seconds. */
export function useNotice() {
  // The object is new for each message, so the same text starts a new timer.
  const [message, setMessage] = useState<{ text: string }>();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(undefined), NOTICE_TIME_MS);
    return () => clearTimeout(timer);
  }, [message]);

  function notify(text: string | undefined) {
    if (text) setMessage({ text });
  }

  return { notice: message?.text, notify };
}
