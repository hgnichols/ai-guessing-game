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
  const isTargetReached = score >= requiredCorrectAnswers;
  
  return (
    <div className="bg-gradient-to-br from-dark-800 to-dark-900 border border-dark-700 rounded-xl p-4 sm:p-6 shadow-lg relative overflow-hidden">
      {/* Corner accents */}
      <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-primary-400 opacity-60"></div>
      <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-primary-400 opacity-60"></div>
      <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-primary-400 opacity-60"></div>
      <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-primary-400 opacity-60"></div>
      
      {/* Scanning line effect */}
      <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary-400 to-transparent animate-scan opacity-30"></div>
      
      <div className="relative z-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 space-y-2 sm:space-y-0">
          {/* Score Display */}
          <div className="flex items-center space-x-3">
            <div className={`w-3 h-3 rounded-full animate-pulse ${isTargetReached ? 'bg-accent-400' : 'bg-primary-400'}`}></div>
            <div className="font-display font-bold text-lg sm:text-xl text-primary-300 tracking-wider">
              SCORE: <span className={`${isTargetReached ? 'text-accent-400' : 'text-primary-400'}`}>
                {score}
              </span>
              <span className="text-dark-400">/{requiredCorrectAnswers}</span>
            </div>
          </div>
          
          {/* Round Info */}
          <div className="text-right">
            <div className="font-mono text-sm text-dark-300 tracking-wider uppercase">
              Round {current}/{total}
            </div>
            <div className="text-xs text-dark-400 font-mono">
              Need {Math.max(0, requiredCorrectAnswers - score)} more to win
            </div>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="w-full bg-dark-700 rounded-full h-3 overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              isTargetReached
                ? 'bg-gradient-to-r from-accent-500 to-accent-400 shadow-[0_0_10px_rgba(34,197,94,0.5)]'
                : 'bg-gradient-to-r from-primary-500 to-secondary-500'
            }`}
            style={{ width: `${Math.min(progressPercentage, 100)}%` }}
          ></div>
        </div>
        
        {/* Status Message */}
        <div className="text-center">
          {isTargetReached ? (
            <div className="inline-flex items-center space-x-2 bg-accent-500/20 border border-accent-500/30 px-3 py-1 rounded-lg">
              <div className="w-2 h-2 bg-accent-400 rounded-full animate-pulse"></div>
              <span className="text-accent-300 font-mono text-xs tracking-wider uppercase">Target Achieved</span>
            </div>
          ) : (
            <div className="inline-flex items-center space-x-2 bg-primary-500/20 border border-primary-500/30 px-3 py-1 rounded-lg">
              <div className="w-2 h-2 bg-primary-400 rounded-full animate-pulse"></div>
              <span className="text-primary-300 font-mono text-xs tracking-wider uppercase">Progress: {progressPercentage}%</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScoreDisplay;