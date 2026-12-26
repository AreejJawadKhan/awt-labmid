import { STUDENT_NAME, STUDENT_REG } from '@/lib/student';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-4 text-center text-sm text-slate-600">
      {STUDENT_NAME} · {STUDENT_REG} · CSC337 Lab Final
    </footer>
  );
}
