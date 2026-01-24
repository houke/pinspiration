import React, { useState } from 'react';
import './LoadingAnimation.css';

const animations = [
  // Floating pins
  'pins',
  // Bouncing hearts
  'hearts',
  // Spinning sparkles
  'sparkles',
  // Waving hand
  'wave',
] as const;

type AnimationType = (typeof animations)[number];

interface LoadingAnimationProps {
  type?: AnimationType;
}

export const LoadingAnimation: React.FC<LoadingAnimationProps> = ({ type }) => {
  // Use useState with lazy initializer - only runs once on mount
  const [animationType] = useState(
    () => type || animations[Math.floor(Math.random() * animations.length)],
  );

  return (
    <div className='loading-animation'>
      {animationType === 'pins' && <PinsAnimation />}
      {animationType === 'hearts' && <HeartsAnimation />}
      {animationType === 'sparkles' && <SparklesAnimation />}
      {animationType === 'wave' && <WaveAnimation />}
      <p className='loading-text'>Finding your inspiration...</p>
    </div>
  );
};

const PinsAnimation: React.FC = () => (
  <div className='pins-container'>
    {[...Array(5)].map((_, i) => (
      <svg
        key={i}
        className={`floating-pin pin-${i}`}
        viewBox='0 0 24 24'
        fill='currentColor'
      >
        <path d='M12 0a12 12 0 0 0-4.37 23.17c-.1-.94-.2-2.4.04-3.44l1.47-6.27s-.38-.76-.38-1.88c0-1.76 1.02-3.08 2.3-3.08 1.08 0 1.6.81 1.6 1.79 0 1.09-.69 2.72-1.05 4.24-.3 1.26.64 2.29 1.88 2.29 2.26 0 4-2.4 4-5.85 0-3.06-2.19-5.2-5.33-5.2-3.63 0-5.77 2.72-5.77 5.54 0 1.1.42 2.28.95 2.92.1.12.12.23.09.35l-.36 1.45c-.05.23-.18.28-.42.17-1.59-.74-2.58-3.06-2.58-4.92 0-4 2.9-7.68 8.36-7.68 4.39 0 7.8 3.13 7.8 7.32 0 4.37-2.75 7.88-6.57 7.88-1.28 0-2.49-.67-2.9-1.46l-.79 3c-.29 1.11-1.06 2.5-1.58 3.35A12 12 0 1 0 12 0z' />
      </svg>
    ))}
  </div>
);

const HeartsAnimation: React.FC = () => (
  <div className='hearts-container'>
    {[...Array(6)].map((_, i) => (
      <svg
        key={i}
        className={`bouncing-heart heart-${i}`}
        viewBox='0 0 24 24'
        fill='currentColor'
      >
        <path d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z' />
      </svg>
    ))}
  </div>
);

const SparklesAnimation: React.FC = () => (
  <div className='sparkles-container'>
    {[...Array(8)].map((_, i) => (
      <svg
        key={i}
        className={`spinning-sparkle sparkle-${i}`}
        viewBox='0 0 24 24'
        fill='currentColor'
      >
        <path d='M12 2L13.09 8.26L18 6L14.74 10.91L21 12L14.74 13.09L18 18L13.09 15.74L12 22L10.91 15.74L6 18L9.26 13.09L3 12L9.26 10.91L6 6L10.91 8.26L12 2Z' />
      </svg>
    ))}
  </div>
);

const WaveAnimation: React.FC = () => (
  <div className='wave-container'>
    <svg className='waving-hand' viewBox='0 0 72 72' fill='none'>
      <g className='hand-group'>
        <path
          fill='#FCEA2B'
          d='M18.5 36c0-3.59 2.91-6.5 6.5-6.5s6.5 2.91 6.5 6.5v16.5c0 3.59-2.91 6.5-6.5 6.5s-6.5-2.91-6.5-6.5V36z'
        />
        <path
          fill='#F4AA41'
          d='M25 29.5c-3.59 0-6.5 2.91-6.5 6.5v16.5c0 3.59 2.91 6.5 6.5 6.5s6.5-2.91 6.5-6.5V36c0-3.59-2.91-6.5-6.5-6.5z'
        />
        <circle cx='25' cy='25' r='8' fill='#FCEA2B' />
        <circle cx='22' cy='23' r='2' fill='#333' />
        <circle cx='28' cy='23' r='2' fill='#333' />
        <path
          d='M22 28c0 0 3 3 6 0'
          stroke='#333'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
      </g>
    </svg>
    <p className='wave-text'>Hey there! 👋</p>
  </div>
);
