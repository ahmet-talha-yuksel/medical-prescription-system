import { CircleCheck, CircleX, Clock, FileText, PackageCheck } from 'lucide-react';
import { statusLabels } from '../../utils/prescriptionStatus.js';

// One icon for each prescription status.
const statusIcons = {
  draft: FileText,
  pending: Clock,
  approved: CircleCheck,
  filled: PackageCheck,
  cancelled: CircleX,
};

// Colored pill that shows a prescription status (colors are in doctor.css).
export default function StatusBadge({ status }) {
  const Icon = statusIcons[status] ?? FileText;

  return (
    <span className={`status-badge status-${status}`}>
      <Icon size={16} aria-hidden="true" />
      {statusLabels[status] ?? status}
    </span>
  );
}