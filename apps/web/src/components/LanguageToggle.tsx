import { LANGUAGE_LIST, type MimimiLanguage } from '@mimimi/core';
import clsx from 'clsx';

interface LanguageToggleProps {
  value: MimimiLanguage;
  onChange: (language: MimimiLanguage) => void;
}

export function LanguageToggle({ value, onChange }: LanguageToggleProps) {
  return (
    <div className="language-toggle" role="group" aria-label="Choose a language">
      {LANGUAGE_LIST.map((language) => (
        <button
          key={language.id}
          type="button"
          className={clsx('chip', value === language.id && 'chip--active')}
          onClick={() => onChange(language.id)}
          aria-pressed={value === language.id}
        >
          {language.label}
        </button>
      ))}
    </div>
  );
}
