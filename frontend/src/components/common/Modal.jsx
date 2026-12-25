import { useEffect } from 'react';
import { X } from 'lucide-react';

/*
 * Popup window shown over a dark background.
 * Props:
 *  - isOpen: show or hide the popup
 *  - title: heading of the popup
 *  - icon: optional element shown above the title
 *  - onClose: optional; if given, the X button, the Escape key and
 *    a click on the dark background close the popup
 */
export default function Modal({ isOpen = false, title = 'Modal', icon, onClose, children }) {
  // Close with the Escape key
  useEffect(() => {
    if (!isOpen || !onClose) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* stopPropagation: a click inside the popup must not close it */}
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        {onClose && (
          <button
            type="button"
            className="icon-button modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
        {icon}
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}