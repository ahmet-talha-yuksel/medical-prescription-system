import { CircleCheck, X } from 'lucide-react';

// Green message box. If onClose is given, an X button is shown to hide it.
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