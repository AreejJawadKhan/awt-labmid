import { STUDENT_NAME, STUDENT_REG } from '@/lib/student';

export default function Footer() {
  return (
    <footer className="mt-12 bg-brand-950 text-sm text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <p>CUI Campus Resource Booking · CSC337 Lab Final</p>
        <p className="font-semibold text-white">{STUDENT_NAME} · {STUDENT_REG}</p>
      </div>
    </footer>
  );
}
