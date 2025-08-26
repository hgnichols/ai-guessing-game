import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../../config/api';
import { discordFetch } from '../../utils/discordApi';
import DailyAverageScore from '../common/DailyAverageScore';

interface HeaderProps {
  title?: string;
  showScore?: boolean;
  score?: number;
  showDailyAverage?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  title = 'AI or Human?',
  showScore = false,
  score = 0,
  showDailyAverage = false,
}) => {
  const [dailyAverageScore, setDailyAverageScore] = useState<number | null>(null);
  const [isLoadingAverage, setIsLoadingAverage] = useState(false);

  useEffect(() => {
    const fetchDailyAverageScore = async () => {
      if (!showScore) return;
      
      setIsLoadingAverage(true);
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
          // If no scores available, don't show the score display
          setDailyAverageScore(null);
        }
      } catch (error) {
        console.error('Error fetching daily average score:', {
          error: error,
          message: error instanceof Error ? error.message : String(error),
          endpoint: API_ENDPOINTS.DAILY_AVERAGE_SCORE_TODAY
        });
        
        setDailyAverageScore(null);
      } finally {
        setIsLoadingAverage(false);
      }
    };

    fetchDailyAverageScore();
  }, [showScore]);

  return (
    <header className="relative bg-gradient-to-r from-dark-900 to-dark-800 border-b border-primary-500/30 shadow-lg">
      {/* Background pattern */}
      <div className="absolute inset-0 bg-circuit opacity-10"></div>
      
      {/* Animated border line */}
      <div className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary-500 to-transparent animate-pulse"></div>
      
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 relative z-10">
        <div className="flex flex-col space-y-3 sm:space-y-4 lg:flex-row lg:justify-between lg:items-center lg:space-y-0">
          {/* Left side - Logo and Title */}
          <div className="flex items-center justify-center lg:justify-start space-x-2 sm:space-x-4">
            {/* Logo/Icon - smaller on mobile */}
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-neon">
              <div className="w-4 h-4 sm:w-6 sm:h-6 border-2 border-white rounded-sm relative">
                <div className="absolute inset-1 bg-white rounded-xs animate-pulse"></div>
              </div>
            </div>
            
            {/* Title with glitch effect - responsive text size */}
            <div className="relative">
              <h1 className="text-lg sm:text-2xl lg:text-3xl font-display font-bold text-primary-400 tracking-wider uppercase" data-text={title}>
                {title}
              </h1>
              <div className="absolute -bottom-1 left-0 w-full h-0.5 bg-gradient-to-r from-primary-500 to-secondary-500 animate-glow"></div>
            </div>
          </div>
          
          {/* Right side - Score and Daily Average */}
          <div className="flex flex-col xs:flex-row items-center xs:items-center space-y-2 xs:space-y-0 xs:space-x-2 sm:space-x-4 w-full lg:w-auto">
            {/* Daily Average Score */}
            {showDailyAverage && (
              <div className="w-full xs:w-auto flex-1 xs:flex-none flex justify-center xs:justify-start">
                <DailyAverageScore className="text-xs sm:text-sm" />
              </div>
            )}
            
            {/* Current Score Display */}
            {showScore && (
              <div className="relative w-auto">
                <div className="bg-gradient-to-r from-dark-800 to-dark-700 border border-primary-500/50 px-3 sm:px-4 py-2 rounded-lg shadow-neon">
                  <div className="flex items-center space-x-2">
                    {/* Status indicator */}
                    <div className="w-2 h-2 bg-primary-400 rounded-full animate-pulse"></div>
                    
                    <span className="font-mono text-xs sm:text-sm text-primary-300 tracking-wider">
                      {isLoadingAverage ? (
                        <span className="flex items-center space-x-1">
                          <span>LOADING</span>
                          <div className="flex space-x-1">
                            <div className="w-1 h-1 bg-primary-400 rounded-full animate-bounce"></div>
                            <div className="w-1 h-1 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                            <div className="w-1 h-1 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          </div>
                        </span>
                      ) : dailyAverageScore !== null ? (
                        <span>Avg: {dailyAverageScore.toFixed(1)}</span>
                      ) : (
                        <span>Avg: N/A</span>
                      )}
                    </span>
                  </div>
                </div>
                
                {/* Corner accents - smaller on mobile */}
                <div className="absolute -top-1 -left-1 w-2 h-2 sm:w-3 sm:h-3 border-l-2 border-t-2 border-primary-400"></div>
                <div className="absolute -top-1 -right-1 w-2 h-2 sm:w-3 sm:h-3 border-r-2 border-t-2 border-primary-400"></div>
                <div className="absolute -bottom-1 -left-1 w-2 h-2 sm:w-3 sm:h-3 border-l-2 border-b-2 border-primary-400"></div>
                <div className="absolute -bottom-1 -right-1 w-2 h-2 sm:w-3 sm:h-3 border-r-2 border-b-2 border-primary-400"></div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Scanning line effect */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary-400 to-transparent animate-scan opacity-30"></div>
      </div>
    </header>
  );
};

export default Header;