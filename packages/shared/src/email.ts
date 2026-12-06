/**
 * COMSATS student emails look like `fa23-bse-044@cuilahore.edu.pk`:
 *   fa|sp  → term (Fall / Spring)
 *   23     → intake year 2023
 *   bse    → program code
 *   044    → roll number
 * The campus comes from the domain (looked up in the EmailDomain table).
 * Emails that do not match return null; the student then fills the fields by hand (Assumption 5).
 */
export interface ParsedStudentEmail {
  term: "FA" | "SP";
  year: number;
  program: string;
  rollNo: string;
  domain: string;
  /** Display form, e.g. "FA23-BSE-044" */
  registration: string;
}

const STUDENT_EMAIL = /^(fa|sp)(\d{2})-([a-z]{2,6})-(\d{3,4})@([a-z0-9.-]+\.[a-z]{2,})$/i;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : normalizeEmail(email.slice(at + 1));
}

export function parseStudentEmail(email: string): ParsedStudentEmail | null {
  const m = STUDENT_EMAIL.exec(normalizeEmail(email));
  if (!m) return null;
  const [, term, yy, program, roll, domain] = m as unknown as [string, string, string, string, string, string];
  const t = term.toUpperCase() as "FA" | "SP";
  const p = program.toUpperCase();
  return {
    term: t,
    year: 2000 + Number(yy),
    program: p,
    rollNo: roll,
    domain,
    registration: `${t}${yy}-${p}-${roll}`,
  };
}

export function looksLikeStudentEmail(email: string): boolean {
  return STUDENT_EMAIL.test(normalizeEmail(email));
}
