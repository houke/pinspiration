import React from 'react';
import type { Pin } from '../services/pinterest';
import './PinCard.css';

interface PinCardProps {
  pin: Pin;
  onNewPin?: () => void;
}

export const PinCard: React.FC<PinCardProps> = ({ pin, onNewPin }) => {
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="pin-card">
      <div className="pin-card-inner">
        <div className="pin-image-container">
          <img 
            src={pin.imageUrl} 
            alt={pin.title} 
            className="pin-image"
            loading="lazy"
          />
          <div className="pin-overlay">
            <a 
              href={pin.link} 
              target="_blank" 
              rel="noopener noreferrer"
              className="view-on-pinterest"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M12 0a12 12 0 0 0-4.37 23.17c-.1-.94-.2-2.4.04-3.44l1.47-6.27s-.38-.76-.38-1.88c0-1.76 1.02-3.08 2.3-3.08 1.08 0 1.6.81 1.6 1.79 0 1.09-.69 2.72-1.05 4.24-.3 1.26.64 2.29 1.88 2.29 2.26 0 4-2.4 4-5.85 0-3.06-2.19-5.2-5.33-5.2-3.63 0-5.77 2.72-5.77 5.54 0 1.1.42 2.28.95 2.92.1.12.12.23.09.35l-.36 1.45c-.05.23-.18.28-.42.17-1.59-.74-2.58-3.06-2.58-4.92 0-4 2.9-7.68 8.36-7.68 4.39 0 7.8 3.13 7.8 7.32 0 4.37-2.75 7.88-6.57 7.88-1.28 0-2.49-.67-2.9-1.46l-.79 3c-.29 1.11-1.06 2.5-1.58 3.35A12 12 0 1 0 12 0z"/>
              </svg>
              View on Pinterest
            </a>
          </div>
        </div>
        
        <div className="pin-content">
          <h2 className="pin-title">{pin.title}</h2>
          
          {pin.description && (
            <p className="pin-description">{pin.description}</p>
          )}
          
          <div className="pin-meta">
            {pin.author && (
              <span className="pin-author">
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
                {pin.author}
              </span>
            )}
            {pin.pubDate && (
              <span className="pin-date">
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                  <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm-8 4H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"/>
                </svg>
                {formatDate(pin.pubDate)}
              </span>
            )}
          </div>
        </div>
        
        {onNewPin && (
          <button className="new-pin-button" onClick={onNewPin}>
            <span>🎲</span> Try Another
          </button>
        )}
      </div>
    </div>
  );
};
