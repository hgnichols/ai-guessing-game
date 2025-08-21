import React from 'react';
import { ScoreDisplayProps } from '../../types';

const ScoreDisplay: React.FC<ScoreDisplayProps> = ({
  score,
  total,
  current,
  requiredCorrectAnswers = 8
}) => {
  // Calculate progress percentage towards required correct answers
  const progressPercentage = Math.round((score / requiredCorrectAnswers) * 100);
  const progressColor = score >= requiredCorrectAnswers ? 'bg-green-600' : 'bg-blue-600';
  
  return (
    <div className="mb-8">
      <div className="flex justify-between items-center mb-2">
        <div className="text-lg font-semibold">
          Score: <span className="text-blue-600">
            {score}
          </span>
          <span className="text-gray-500">/{requiredCorrectAnswers}</span>
        </div>
        <div className="text-sm text-gray-600">
          <div className="text-right">
            <div>Round {current} of {total}</div>
            <div className="text-xs text-gray-500">
              Need {Math.max(0, requiredCorrectAnswers - score)} more to win
            </div>
          </div>
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <div
          className={`${progressColor} h-2.5 rounded-full transition-all duration-300 ease-in-out`}
          style={{ width: `${Math.min(progressPercentage, 100)}%` }}
        ></div>
      </div>
      
      <div className="text-xs text-gray-500 mt-1 text-center">
        {score >= requiredCorrectAnswers ? (
          <span className="text-green-600 font-medium">Target reached! 🎉</span>
        ) : (
          <span>Progress towards target score</span>
        )}
      </div>
    </div>
  );
};

export default ScoreDisplay;