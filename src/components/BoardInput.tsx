import React from 'react';
import './BoardInput.css';

interface BoardInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  error?: string;
}

export const BoardInput: React.FC<BoardInputProps> = ({
  value,
  onChange,
  onSubmit,
  disabled = false,
  error,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !disabled) {
      onSubmit();
    }
  };

  return (
    <div className='board-input-container'>
      <div className={`board-input-wrapper ${error ? 'has-error' : ''}`}>
        <div className='input-icon'>
          <svg viewBox='0 0 24 24' fill='currentColor'>
            <path d='M12 0a12 12 0 0 0-4.37 23.17c-.1-.94-.2-2.4.04-3.44l1.47-6.27s-.38-.76-.38-1.88c0-1.76 1.02-3.08 2.3-3.08 1.08 0 1.6.81 1.6 1.79 0 1.09-.69 2.72-1.05 4.24-.3 1.26.64 2.29 1.88 2.29 2.26 0 4-2.4 4-5.85 0-3.06-2.19-5.2-5.33-5.2-3.63 0-5.77 2.72-5.77 5.54 0 1.1.42 2.28.95 2.92.1.12.12.23.09.35l-.36 1.45c-.05.23-.18.28-.42.17-1.59-.74-2.58-3.06-2.58-4.92 0-4 2.9-7.68 8.36-7.68 4.39 0 7.8 3.13 7.8 7.32 0 4.37-2.75 7.88-6.57 7.88-1.28 0-2.49-.67-2.9-1.46l-.79 3c-.29 1.11-1.06 2.5-1.58 3.35A12 12 0 1 0 12 0z' />
          </svg>
        </div>
        <input
          type='url'
          className='board-input'
          placeholder='Paste a Pinterest board URL...'
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          autoFocus
        />
        {value && (
          <button
            className='clear-button'
            onClick={() => onChange('')}
            disabled={disabled}
            aria-label='Clear input'
          >
            <svg viewBox='0 0 24 24' fill='currentColor'>
              <path d='M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z' />
            </svg>
          </button>
        )}
      </div>
      {error && <p className='error-message'>{error}</p>}
      <p className='hint'>
        Example: https://www.pinterest.com/madeofhonournl/regenboogjes/ or
        https://pin.it/6FgbJZAAn
      </p>
    </div>
  );
};
