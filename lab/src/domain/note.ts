export type NoteInput = {
  title: string;
  done: boolean;
};

export type ValidationResult =
  | { ok: true; value: NoteInput }
  | { ok: false; error: string };

export function validateNoteInput(value: unknown): ValidationResult {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, error: 'Body must be a JSON object' };
  }

  const candidate = value as { title?: unknown; done?: unknown };
  if (
    typeof candidate.title !== 'string' ||
    candidate.title.trim().length < 2 ||
    candidate.title.trim().length > 200
  ) {
    return { ok: false, error: 'title must be a string from 2 to 200 characters' };
  }

  if (
    candidate.done !== undefined &&
    typeof candidate.done !== 'boolean'
  ) {
    return { ok: false, error: 'done must be a boolean' };
  }

  return {
    ok: true,
    value: {
      title: candidate.title.trim(),
      done: candidate.done === true,
    },
  };
}
