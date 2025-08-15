import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../../config/api';

interface HeaderProps {
  title?: string;
  showScore?: boolean;
  score?: number;
}

const Header: React.FC<HeaderProps> = ({
  title = 'AI or Human?',
  showScore = false,
  score = 0,
}) => {
  const [dailyAverageScore, setDailyAverageScore] = useState<number | null>(null);
  const [isLoadingAverage, setIsLoadingAverage] = useState(false);

  useEffect(() => {
    const fetchDailyAverageScore = async () => {
      if (!showScore) return;
      
      setIsLoadingAverage(true);
      try {
        const response = await fetch(API_ENDPOINTS.DAILY_AVERAGE_SCORE_TODAY);
        if (response.ok) {
          const data = await response.json();
          setDailyAverageScore(data.averageScore);
        } else {
          // If no scores available, don't show the score display
          setDailyAverageScore(null);
        }
      } catch (error) {
        console.error('Error fetching daily average score:', error);
        setDailyAverageScore(null);
      } finally {
        setIsLoadingAverage(false);
      }
    };

    fetchDailyAverageScore();
  }, [showScore]);

  return (
    <header className="bg-white shadow-sm">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center">
          <h1 className="text-2xl font-bold text-gray-900">
            {title}
          </h1>
        </div>
        
        {showScore && (
          <div className="bg-primary-100 text-primary-800 px-3 py-1 rounded-full text-sm font-medium">
            {isLoadingAverage ? (
              'Loading...'
            ) : dailyAverageScore !== null ? (
              `Daily Average Score: ${dailyAverageScore.toFixed(1)}`
            ) : (
              'Daily Average Score: N/A'
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;