import React, { useState } from 'react';
import Container from '../common/Container';
import Header from '../layout/Header';
import Button from '../common/Button';
import DailyAverageScore from '../common/DailyAverageScore';
import { UserSelection } from '../../types';

interface ResultsScreenProps {
  score: number;
  totalRounds: number;
  userSelections: UserSelection[];
  accuracy: number;
  onPlayAgain: (() => void) | null;
  hasPlayedToday?: boolean;
  gameDate?: Date;
  onCheckNewContent?: () => Promise<boolean>;
  requiredCorrectAnswers?: number;
}

const ResultsScreen: React.FC<ResultsScreenProps> = ({
  score,
  totalRounds,
  userSelections,
  accuracy,
  onPlayAgain,
  hasPlayedToday = false,
  gameDate,
  onCheckNewContent,
  requiredCorrectAnswers = 8,
}) => {
  const [isCheckingContent, setIsCheckingContent] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null);

  const handleCheckNewContent = async () => {
    if (!onCheckNewContent) return;
    
    setIsCheckingContent(true);
    setRefreshMessage(null);
    try {
      const success = await onCheckNewContent();
      if (success) {
        // Content was refreshed, user will see the updated state
        setRefreshMessage('New content found! You can now play a new game.');
        console.log('New content found and loaded!');
      } else {
        // No new content available
        setRefreshMessage('No new content available yet. Check back later!');
        console.log('No new content available');
      }
    } catch (error) {
      console.error('Error refreshing content:', error);
      setRefreshMessage('Error refreshing content. Please try again.');
    } finally {
      setIsCheckingContent(false);
    }
  };
  
  // Determine if game was won
  const gameWon = score >= requiredCorrectAnswers;
  
  // Determine performance message based on results
  const getPerformanceMessage = () => {
    if (gameWon) {
      return `🎉 Congratulations! You won by reaching ${requiredCorrectAnswers} correct answers!`;
    } else {
      return `😔 You didn't reach the target this time. Come back tomorrow for a new challenge!`;
    }
  };

  const getResultTitle = () => {
    if (gameWon) return "🎉 You Won! 🏆";
    return "😔 You Lost";
  };

  const getResultBadge = () => {
    if (gameWon) {
      return (
        <div className="inline-block bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium mb-2">
          🎉 Victory! You reached the target score! 🏆
        </div>
      );
    }
    
    if (hasPlayedToday && gameDate) {
      return (
        <div className="inline-block bg-red-100 text-red-800 px-4 py-2 rounded-full text-sm font-medium mb-2">
          😔 Challenge Failed - Didn't reach target score
        </div>
      );
    }
    
    return (
      <div className="inline-block bg-red-100 text-red-800 px-4 py-2 rounded-full text-sm font-medium mb-2">
        😔 Game Lost - Target not reached
      </div>
    );
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="Results" />
      
      <Container maxWidth="md" className="py-12">
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {getResultTitle()}
            </h1>
            <div className="mb-4">
              {getResultBadge()}
              {hasPlayedToday && gameDate ? (
                <p className="text-gray-600">
                  {gameDate.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              ) : (
                <p className="text-gray-600">
                  {gameWon
                    ? `🎯 You successfully reached the target of ${requiredCorrectAnswers} correct answers!`
                    : `❌ You needed ${requiredCorrectAnswers} correct answers to win, but only got ${score}`
                  }
                </p>
              )}
            </div>
          </div>
          
          <div className="flex justify-center mb-8">
            <div className={`w-48 h-48 rounded-full flex items-center justify-center ${
              gameWon ? 'bg-green-100' : 'bg-red-100'
            }`}>
              <div className="text-center">
                <div className={`text-5xl font-bold ${
                  gameWon ? 'text-green-600' : 'text-red-600'
                }`}>
                  {accuracy}%
                </div>
                <div className={`text-sm mt-1 ${
                  gameWon ? 'text-green-800' : 'text-red-800'
                }`}>
                  Accuracy
                </div>
              </div>
            </div>
          </div>
          
          <div className="text-center mb-8">
            <div className="text-4xl font-bold text-gray-900 mb-2">
              {score} / {totalRounds}
            </div>
            <p className="text-gray-600">
              Correct answers
            </p>
            <p className={`text-sm mt-1 font-medium ${
              gameWon ? 'text-green-600' : 'text-red-600'
            }`}>
              {gameWon
                ? `🎉 Victory! You reached ${score}/${requiredCorrectAnswers} required answers!`
                : `💔 Defeat! You got ${score}/${requiredCorrectAnswers} required answers`
              }
            </p>
          </div>
          
          <div className="text-center mb-8">
            <p className="text-xl text-gray-800">
              {getPerformanceMessage()}
            </p>
          </div>

          {hasPlayedToday && (
            <DailyAverageScore className="mb-6" />
          )}

          {hasPlayedToday && (
            <div className="text-center mb-8 p-4 bg-blue-50 rounded-lg">
              <p className="text-blue-800 font-medium">
                🎉 You've completed today's challenge!
              </p>
              <p className="text-blue-600 text-sm mt-1">
                Come back tomorrow for a new set of texts to identify.
              </p>
            </div>
          )}
          
          <div className="border-t border-gray-200 pt-6 mt-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              What did you learn?
            </h2>
            <p className="text-gray-600 mb-4">
              AI-generated text often has these characteristics:
            </p>
            <ul className="list-disc pl-5 text-gray-600 space-y-2">
              <li>More formal and precise language</li>
              <li>Consistent tone throughout</li>
              <li>Sometimes uses more complex sentence structures</li>
              <li>May include very specific details and numbers</li>
              <li>Can sometimes sound overly explanatory</li>
            </ul>
          </div>
        </div>
        
        <div className="text-center">
          {onPlayAgain ? (
            <Button
              onClick={onPlayAgain}
              variant="primary"
              size="large"
            >
              Play Again
            </Button>
          ) : (
            <div className="space-y-4">
              <p className="text-gray-500">
                Your results have been saved. Check back tomorrow for a new challenge!
              </p>
              {onCheckNewContent && (
                <div className="space-y-3">
                  <Button
                    onClick={handleCheckNewContent}
                    variant="secondary"
                    size="large"
                    disabled={isCheckingContent}
                  >
                    {isCheckingContent ? 'Refreshing Content...' : 'Refresh Content'}
                  </Button>
                  {refreshMessage && (
                    <div className={`p-3 rounded-lg text-sm ${
                      refreshMessage.includes('New content found')
                        ? 'bg-green-100 text-green-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {refreshMessage}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};

export default ResultsScreen;