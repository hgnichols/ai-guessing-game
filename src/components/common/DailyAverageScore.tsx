import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../../config/api';

interface DailyAverageScoreProps {
  className?: string;
}

const DailyAverageScore: React.FC<DailyAverageScoreProps> = ({ className = '' }) => {
  const [dailyAverageScore, setDailyAverageScore] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDailyAverageScore = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(API_ENDPOINTS.DAILY_AVERAGE_SCORE_TODAY);
        if (response.ok) {
          const data = await response.json();
          setDailyAverageScore(data.averageScore);
        } else {
          setDailyAverageScore(null);
        }
      } catch (error) {
        console.error('Error fetching daily average score:', error);
        setDailyAverageScore(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDailyAverageScore();
  }, []);

  if (isLoading) {
    return (
      <div className={`bg-blue-50 border border-blue-200 rounded-lg p-4 ${className}`}>
        <div className="text-center">
          <div className="text-sm text-blue-600">Loading daily average...</div>
        </div>
      </div>
    );
  }

  if (dailyAverageScore === null) {
    return (
      <div className={`bg-blue-50 border border-blue-200 rounded-lg p-4 ${className}`}>
        <div className="text-center">
          <div className="text-sm text-blue-600 font-medium mb-1">Today's Community Average</div>
          <div className="text-2xl font-bold text-blue-800">0.0</div>
          <div className="text-xs text-blue-600">out of 10</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-blue-50 border border-blue-200 rounded-lg p-4 ${className}`}>
      <div className="text-center">
        <div className="text-sm text-blue-600 font-medium mb-1">Today's Community Average</div>
        <div className="text-2xl font-bold text-blue-800">{dailyAverageScore.toFixed(1)}</div>
        <div className="text-xs text-blue-600">out of 10</div>
      </div>
    </div>
  );
};

export default DailyAverageScore;