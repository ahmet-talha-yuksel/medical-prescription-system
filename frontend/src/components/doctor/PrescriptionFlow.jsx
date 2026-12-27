import { Link } from 'react-router';
import { ChevronRight, CircleCheck, CircleX, Clock, FileText, PackageCheck } from 'lucide-react';

// The steps a prescription goes through, in order.
const steps = [
  { status: 'draft', label: 'Draft', hint: 'Still being written', icon: FileText },
  { status: 'pending', label: 'At the pharmacy', hint: 'Waiting for approval', icon: Clock },
  { status: 'approved', label: 'Approved', hint: 'Waiting to be filled', icon: CircleCheck },
  { status: 'filled', label: 'Filled', hint: 'Given to the patient', icon: PackageCheck },
];

/**
 * Shows how many prescriptions are at each step: draft -> pending -> approved -> filled.
 * Each step opens "My Prescriptions" filtered to that status.
 * Props:
 *  - counts: { draft: 2, pending: 1, ... }
 *  - total: number of all prescriptions (for the bar under each step)
 */
export default function PrescriptionFlow({ counts, total }) {
  const cancelled = counts.cancelled ?? 0;

  return (
    <>
      <ol className="flow-steps">
        {steps.map(({ status, label, hint, icon: Icon }, index) => {
          const count = counts[status] ?? 0;
          const percent = total > 0 ? Math.round((count / total) * 100) : 0;

          return (
            <li key={status} className={`flow-step flow-${status}`}>
              <Link to="/doctor/prescriptions" state={{ status }}>
                <span className="flow-step-top">
                  <span className="flow-icon">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="flow-count">{count}</span>
                </span>
                <span className="flow-label">{label}</span>
                <span className="flow-hint">{hint}</span>
                <span className="flow-bar" aria-hidden="true">
                  <span style={{ width: `${percent}%` }} />
                </span>
                <span className="sr-only">{percent}% of your prescriptions</span>
              </Link>
              {index < steps.length - 1 && (
                <ChevronRight size={20} className="flow-arrow" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>

      {cancelled > 0 && (
        <p className="flow-note">
          <CircleX size={16} aria-hidden="true" />
          {cancelled} cancelled {cancelled === 1 ? 'prescription' : 'prescriptions'}
        </p>
      )}
    </>
  );
}
