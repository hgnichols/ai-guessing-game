import React from 'react';
import { FeedbackProps } from '../../types';

const FeedbackMessage: React.FC<FeedbackProps> = ({ isCorrect, message }) => {
  const feedbackClasses = `
    inline-block px-3 py-1 rounded-lg shadow text-center
    ${isCorrect ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-red-100 text-red-800 border border-red-300'}
  `;
  
  const icon = isCorrect ? '✓' : '✗';
  
  return (
    <div className={feedbackClasses}>
      <span className="text-xl mr-2 font-bold">{icon}</span>
      <span className="text-base font-medium">{message}</span>
    </div>
  );
};

export default FeedbackMessage;