import React, { useState, useEffect, useRef } from 'react';
import { Phone, X } from 'lucide-react';
import { IVR_CONFIG } from '../config/ivrConfig';

export default function IVRCallButton() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Close popup when user clicks outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close popup when user presses Escape key
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const togglePopup = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <div
      ref={containerRef}
      className="jeevraksha-ivr-container"
    >
      {/* Clean Compact IVR Helpline Popup Card */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ivr-popup-title"
          className="jeevraksha-ivr-popup"
        >
          {/* Phone Icon Header */}
          <div className="jeevraksha-ivr-icon-wrap">
            <Phone size={22} strokeWidth={2.2} />
          </div>

          {/* Header Title */}
          <h3 id="ivr-popup-title" className="jeevraksha-ivr-title">
            {IVR_CONFIG.TOOLTIP_TITLE}
          </h3>

          {/* Large Readable Phone Number as Visual Focus */}
          <div className="jeevraksha-ivr-number-box">
            <a
              href={IVR_CONFIG.TEL_LINK}
              className="jeevraksha-ivr-number-link"
            >
              {IVR_CONFIG.DISPLAY_NUMBER}
            </a>
          </div>

          {/* Helper Description */}
          <p className="jeevraksha-ivr-desc">
            {IVR_CONFIG.POPUP_DESCRIPTION}
          </p>

          {/* Action Buttons: Cancel and Call */}
          <div className="jeevraksha-ivr-actions">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="jeevraksha-ivr-btn-cancel"
            >
              Cancel
            </button>

            <a
              href={IVR_CONFIG.TEL_LINK}
              onClick={() => setIsOpen(false)}
              className="jeevraksha-ivr-btn-call"
            >
              <Phone size={13} strokeWidth={2.5} />
              Call
            </a>
          </div>
        </div>
      )}

      {/* Desktop Tooltip (Displayed when popup is closed) */}
      {!isOpen && (
        <div
          role="tooltip"
          id="ivr-tooltip"
          className="jeevraksha-ivr-tooltip"
        >
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#34D399' }}>
            {IVR_CONFIG.TOOLTIP_TITLE}
          </div>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#FFFFFF' }}>
            {IVR_CONFIG.DISPLAY_NUMBER}
          </div>
        </div>
      )}

      {/* Floating IVR Action Button */}
      <button
        type="button"
        onClick={togglePopup}
        aria-label={IVR_CONFIG.LABEL}
        aria-expanded={isOpen}
        aria-describedby={!isOpen ? "ivr-tooltip" : undefined}
        className="jeevraksha-ivr-float"
      >
        {isOpen ? <X size={24} strokeWidth={2.2} /> : <Phone size={24} strokeWidth={2.2} />}
      </button>
    </div>
  );
}
