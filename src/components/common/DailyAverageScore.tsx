import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../../config/api';
import { discordFetch } from '../../utils/discordApi';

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
        const response = await discordFetch(API_ENDPOINTS.DAILY_AVERAGE_SCORE_TODAY);
        if (response.ok) {
          // Check content type before parsing JSON
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            setDailyAverageScore(data.averageScore);
          } else {
            console.warn('Daily average score API returned non-JSON response');
            setDailyAverageScore(null);
          }
        } else {
          setDailyAverageScore(null);
        }
      } catch (error) {
        console.error('Error fetching daily average score:', {
          error: error,
          message: error instanceof Error ? error.message : String(error),
          endpoint: API_ENDPOINTS.DAILY_AVERAGE_SCORE_TODAY
        });
        
        // Handle Discord API errors with fallback data (same as random-texts)
        if (error instanceof Error &&
            (error.message.includes('Discord CSP blocks') ||
             error.message.includes('Discord proxy returned') ||
             error.message.includes('Expected JSON response'))) {
          console.warn('🚫 Using fallback average score due to Discord API restrictions');
          console.warn('📋 This usually means Discord proxy URL mapping needs configuration');
          // Show a default average score instead of null
          setDailyAverageScore(5.0); // Default fallback score
        } else {
          setDailyAverageScore(null);
        }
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