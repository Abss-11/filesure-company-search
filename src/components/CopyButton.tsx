import { useEffect, useState } from 'react';

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 2000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text); // needs https or localhost
      setMessage('Copied');
    } catch {
      setMessage('Could not copy. Select the text instead.');
    }
  };

  return (
    <span className="copy">
      <button type="button" onClick={copy}>{label}</button>
      <span role="status">{message}</span>
    </span>
  );
}
