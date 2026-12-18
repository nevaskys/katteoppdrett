import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  it('starts hidden and toggles visibility without changing or submitting the password', () => {
    const submit = vi.fn();
    render(<form onSubmit={submit}><PasswordInput aria-label="Passord" defaultValue="Test1234" /></form>);
    const input = screen.getByLabelText('Passord');
    expect(input).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Vis passord' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('Test1234');
    fireEvent.click(screen.getByRole('button', { name: 'Skjul passord' }));
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveValue('Test1234');
    expect(submit).not.toHaveBeenCalled();
  });
});