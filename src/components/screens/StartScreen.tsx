import React from 'react';
import Container from '../common/Container';
import Button from '../common/Button';
import Header from '../layout/Header';
import DailyAverageScore from '../common/DailyAverageScore';

interface StartScreenProps {
  onStart: () => void;
  isLoading?: boolean;
  gameDate?: Date;
  requiredCorrectAnswers?: number;
  totalRounds?: number;
}

const StartScreen: React.FC<StartScreenProps> = ({
  onStart,
  isLoading = false,
  gameDate,
  requiredCorrectAnswers = 8,
  totalRounds = 10
}) => {
  return (
    <div className="min-h-screen bg-dark-950 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 bg-circuit opacity-5"></div>
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl animate-pulse-slow"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary-500/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }}></div>
      
      <Header showDailyAverage={!!gameDate} />
      
      <Container maxWidth="md" className="py-6 sm:py-12 px-4 sm:px-6 relative z-10">
        {/* Hero Section */}
        <div className="text-center mb-8 sm:mb-16">
          <div className="relative inline-block mb-6 sm:mb-8">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary-400 via-secondary-400 to-primary-400 animate-glow tracking-wider">
              AI OR HUMAN?
            </h1>
            <div className="absolute -inset-2 sm:-inset-4 bg-gradient-to-r from-primary-500/20 to-secondary-500/20 blur-xl rounded-lg"></div>
          </div>
          
          {gameDate ? (
            <div className="mb-6 sm:mb-8">
              <div className="inline-flex items-center bg-gradient-to-r from-primary-600 to-primary-700 border border-primary-500 px-4 sm:px-6 py-2 sm:py-3 rounded-lg shadow-neon mb-4">
                <div className="w-2 h-2 bg-accent-400 rounded-full animate-pulse mr-2 sm:mr-3"></div>
                <span className="font-display font-semibold text-white tracking-wider uppercase text-xs sm:text-sm">
                  Daily Challenge
                </span>
              </div>
              
              <div className="bg-gradient-to-br from-dark-800 to-dark-900 border border-dark-700 rounded-xl p-4 sm:p-6 shadow-lg">
                <p className="text-lg sm:text-xl text-primary-300 font-mono mb-2">
                  {gameDate.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
                <div className="flex flex-col xs:flex-row items-center justify-center space-y-2 xs:space-y-0 xs:space-x-4 sm:space-x-6 text-dark-300">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 sm:w-3 sm:h-3 bg-secondary-500 rounded-full"></div>
                    <span className="font-mono text-xs sm:text-sm">{totalRounds} PAIRS</span>
                  </div>
                  <div className="hidden xs:block w-px h-4 bg-dark-600"></div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 sm:w-3 sm:h-3 bg-accent-500 rounded-full"></div>
                    <span className="font-mono text-xs sm:text-sm">{requiredCorrectAnswers} TO WIN</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-6 sm:mb-8">
              <div className="inline-flex items-center bg-gradient-to-r from-secondary-600 to-secondary-700 border border-secondary-500 px-4 sm:px-6 py-2 sm:py-3 rounded-lg shadow-[0_0_20px_rgba(251,191,36,0.3)] mb-4">
                <div className="w-2 h-2 bg-primary-400 rounded-full animate-pulse mr-2 sm:mr-3"></div>
                <span className="font-display font-semibold text-white tracking-wider uppercase text-xs sm:text-sm">
                  AI Detection Challenge
                </span>
              </div>
              
              <div className="bg-gradient-to-br from-dark-800 to-dark-900 border border-dark-700 rounded-xl p-4 sm:p-6 shadow-lg">
                <p className="text-lg sm:text-xl text-secondary-300 font-mono mb-2">
                  Get {requiredCorrectAnswers} correct out of {totalRounds} pairs!
                </p>
                <p className="text-dark-300 font-mono text-sm">
                  Test your ability to identify AI-generated text
                </p>
              </div>
            </div>
          )}
        </div>
        
        {/* Instructions Card */}
        <div className="card-robotic p-4 sm:p-6 lg:p-8 mb-6 sm:mb-8 relative">
          <div className="absolute top-3 sm:top-4 left-3 sm:left-4 flex space-x-1">
            <div className="w-2 h-2 sm:w-3 sm:h-3 bg-red-500 rounded-full"></div>
            <div className="w-2 h-2 sm:w-3 sm:h-3 bg-secondary-500 rounded-full"></div>
            <div className="w-2 h-2 sm:w-3 sm:h-3 bg-accent-500 rounded-full"></div>
          </div>
          
          <h2 className="text-xl sm:text-2xl font-display font-bold text-primary-400 mb-4 sm:mb-6 tracking-wider uppercase text-center">
            Mission Briefing
          </h2>
          
          <div className="space-y-4 sm:space-y-6 text-dark-200 relative z-10">
            <div className="flex items-start space-x-3 sm:space-x-4">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center flex-shrink-0 shadow-neon">
                <span className="text-white font-mono font-bold text-xs sm:text-sm">01</span>
              </div>
              <p className="font-body text-sm sm:text-base">
                In each round, you'll analyze two text samples - one generated by AI and one written by a human.
              </p>
            </div>
            
            <div className="flex items-start space-x-3 sm:space-x-4">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-secondary-500 to-secondary-700 rounded-lg flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                <span className="text-white font-mono font-bold text-xs sm:text-sm">02</span>
              </div>
              <p className="font-body text-sm sm:text-base">
                Your mission: identify which text was generated by AI by clicking on it.
              </p>
            </div>
            
            <div className="flex items-start space-x-3 sm:space-x-4">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-accent-500 to-accent-700 rounded-lg flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(34,197,94,0.5)]">
                <span className="text-white font-mono font-bold text-xs sm:text-sm">03</span>
              </div>
              <p className="font-body text-sm sm:text-base">
                Receive immediate feedback and track your progress throughout the challenge.
              </p>
            </div>
            
            <div className="bg-gradient-to-r from-primary-500/10 to-secondary-500/10 border border-primary-500/30 rounded-lg p-3 sm:p-4 mt-4 sm:mt-6">
              <p className="font-display font-semibold text-primary-300 text-center text-sm sm:text-base">
                <span className="text-accent-400">OBJECTIVE:</span> Achieve {requiredCorrectAnswers} correct identifications out of {totalRounds} text pairs
              </p>
            </div>
          </div>
        </div>
        
        {/* Start Button */}
        <div className="text-center">
          <Button
            onClick={onStart}
            variant="primary"
            size="large"
            disabled={isLoading}
            className="relative group"
          >
            {isLoading ? (
              <div className="flex items-center justify-center space-x-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="font-mono tracking-wider">INITIALIZING...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-3">
                <span className="font-display tracking-wider">INITIATE CHALLENGE</span>
                <div className="w-0 h-0 border-l-4 border-l-white border-y-2 border-y-transparent group-hover:translate-x-1 transition-transform"></div>
              </div>
            )}
          </Button>
        </div>
      </Container>
    </div>
  );
};

export default StartScreen;