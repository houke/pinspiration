import React from 'react';
import './InspireButton.css';

interface InspireButtonProps {
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export const InspireButton: React.FC<InspireButtonProps> = ({
  onClick,
  loading = false,
  disabled = false
}) => {
  return (
    <button
      className={`inspire-button ${loading ? 'loading' : ''}`}
      onClick={onClick}
      disabled={disabled || loading}
    >
      <span className="button-content">
        {loading ? (
          <>
            <span className="spinner"></span>
            <span>Getting inspired...</span>
          </>
        ) : (
          <>
            <span className="sparkle">✨</span>
            <span>Inspire Me!</span>
            <span className="sparkle">✨</span>
          </>
        )}
      </span>
      <span className="button-glow"></span>
    </button>
  );
};
