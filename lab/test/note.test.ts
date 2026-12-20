import { describe, expect, it } from 'bun:test';
import { validateNoteInput } from '../src/domain/note';

describe('validateNoteInput', () => {
  it('accepts a valid note', () => {
    expect(validateNoteInput({ title: '  Купить молоко ', done: true })).toEqual({
      ok: true,
      value: { title: 'Купить молоко', done: true },
    });
  });

  it('uses false as the default done value', () => {
    expect(validateNoteInput({ title: 'Позвонить' })).toEqual({
      ok: true,
      value: { title: 'Позвонить', done: false },
    });
  });

  it('rejects a short title', () => {
    const result = validateNoteInput({ title: 'x' });
    expect(result.ok).toBe(false);
  });

  it('rejects a non-boolean done value', () => {
    const result = validateNoteInput({ title: 'Задача', done: 'yes' });
    expect(result.ok).toBe(false);
  });
});
