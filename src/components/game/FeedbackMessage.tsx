import React from 'react';
import { FeedbackProps } from '../../types';

const FeedbackMessage: React.FC<FeedbackProps> = ({ isCorrect, message }) => {
  // Simple, reliable styling without complex animations
  const feedbackClasses = `
    p-6 rounded-lg shadow-lg text-center
    ${isCorrect ? 'bg-green-100 text-green-800 border-2 border-green-300' : 'bg-red-100 text-red-800 border-2 border-red-300'}
  `;
  
  // Icon based on correctness
  const icon = isCorrect ? '✓' : '✗';
  
  return (
    <div className={feedbackClasses}>
      <div className="flex items-center justify-center">
        <span className="text-3xl mr-3 font-bold">{icon}</span>
        <p className="text-lg font-medium">{message}</p>
      </div>
    </div>
  );
};

export default FeedbackMessage;