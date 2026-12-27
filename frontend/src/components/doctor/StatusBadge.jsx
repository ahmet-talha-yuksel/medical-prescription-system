import { CircleCheck, CircleX, Clock, FileText, PackageCheck } from 'lucide-react';
import { statusLabels } from '../../utils/prescriptionStatus.js';

// Her reçete durumu için bir ikon.
const statusIcons = {
  draft: FileText,
  pending: Clock,
  approved: CircleCheck,
  filled: PackageCheck,
  cancelled: CircleX,
};

// Reçete durumunu gösteren renkli etiket (renkler doctor.css'te).
export default function StatusBadge({ status }) {
  const Icon = statusIcons[status] ?? FileText;

  return (
    <span className={`status-badge status-${status}`}>
      <Icon size={16} aria-hidden="true" />
      {statusLabels[status] ?? status}
    </span>
  );
}