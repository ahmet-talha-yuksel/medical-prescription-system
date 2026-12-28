import { useEffect } from 'react';
import { X } from 'lucide-react';

/*
 * Karanlık arka plan üzerinde gösterilen açılır pencere.
 * Props:
 *  - isOpen: pencereyi göster veya gizle
 *  - title: pencerenin başlığı
 *  - icon: başlığın üstünde gösterilen isteğe bağlı öğe
 *  - onClose: isteğe bağlı; verilirse X butonu, Escape tuşu ve
 *    karanlık arka plana tıklama pencereyi kapatır
 */
export default function Modal({ isOpen = false, title = 'Modal', icon, onClose, children }) {
  // Escape tuşuyla kapat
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
      {/* stopPropagation: pencerenin içine tıklamak onu kapatmamalı */}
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