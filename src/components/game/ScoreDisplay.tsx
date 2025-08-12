import React from 'react';
import { ScoreDisplayProps } from '../../types';

const ScoreDisplay: React.FC<ScoreDisplayProps> = ({ score, total, current }) => {
  // Calculate progress percentage
  const progressPercentage = Math.round((current / total) * 100);
  
  return (
    <div className="mb-8">
      <div className="flex justify-between items-center mb-2">
        <div className="text-lg font-semibold">
          Score: <span className="text-primary-600">{score}</span>
        </div>
        <div className="text-sm text-gray-600">
          Question {current} of {total}
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <div 
          className="bg-primary-600 h-2.5 rounded-full transition-all duration-300 ease-in-out" 
          style={{ width: `${progressPercentage}%` }}
        ></div>
      </div>
    </div>
  );
};

export default ScoreDisplay;