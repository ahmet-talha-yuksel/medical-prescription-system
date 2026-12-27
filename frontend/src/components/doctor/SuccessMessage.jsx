import { CircleCheck, X } from 'lucide-react';

// Yeşil mesaj kutusu. onClose verilirse kapatmak için X butonu gösterilir.
export default function SuccessMessage({ children, onClose }) {
  return (
    <div className="success-message" role="status">
      <CircleCheck size={22} aria-hidden="true" />
      <span>{children}</span>
      {onClose && (
        <button
          type="button"
          className="icon-button"
          onClick={onClose}
          aria-label="Dismiss message"
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}