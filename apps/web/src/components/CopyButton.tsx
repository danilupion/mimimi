import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

interface CopyButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export function CopyButton({ text, label = 'Copy link', className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number>();

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      timeoutRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.warn('Unable to access clipboard, falling back to prompt', error);
      window.prompt('Copy this link', text); // eslint-disable-line no-alert
    }
  };

  return (
    <button type="button" onClick={handleCopy} className={clsx('button secondary', className)}>
      {copied ? 'Copied!' : label}
    </button>
  );
}
