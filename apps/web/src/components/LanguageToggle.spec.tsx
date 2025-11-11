import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LanguageToggle } from './LanguageToggle.tsx';

describe('LanguageToggle', () => {
  it('invokes onChange when selecting another language', () => {
    const handleChange = vi.fn();
    render(<LanguageToggle value="en" onChange={handleChange} />);

    fireEvent.click(screen.getByRole('button', { name: /español/i }));

    expect(handleChange).toHaveBeenCalledWith('es');
  });
});
