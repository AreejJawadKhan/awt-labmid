'use client';

import { useFormStatus } from 'react-dom';

export default function StatusButton({ label, danger, confirmText }: { label: string; danger?: boolean; confirmText?: string }) {
  const { pending } = useFormStatus(); // true while this form's Server Action runs
  return (
    <button
      className={danger ? 'btn-danger' : 'btn-light'}
      disabled={pending}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {pending ? 'Saving…' : label}
    </button>
  );
}
