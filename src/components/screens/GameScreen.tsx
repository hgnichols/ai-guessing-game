import React, { useState, useEffect } from 'react';
import Container from '../common/Container';
import Header from '../layout/Header';
import ScoreDisplay from '../game/ScoreDisplay';
import TextOption from '../game/TextOption';
import FeedbackMessage from '../game/FeedbackMessage';
import { TextEntry } from '../../types';

interface GameScreenProps {
  aiText: TextEntry | null;
  humanText: TextEntry | null;
  currentRound: number;
  totalRounds: number;
  score: number;
  onMakeSelection: (selectedText: string, isAI: boolean) => Promise<void>;
  isLoading: boolean;
  requiredCorrectAnswers?: number;
}

const GameScreen: React.FC<GameScreenProps> = ({
  aiText,
  humanText,
  currentRound,
  totalRounds,
  score,
  onMakeSelection,
  isLoading,
  requiredCorrectAnswers = 8,
}) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [showFeedbackMessage, setShowFeedbackMessage] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [aiOnLeft, setAiOnLeft] = useState(false);

  // Check if we have proper pairing (AI text based on human text)
  const hasProperPairing = aiText?.basedOnTextId === humanText?.id;

  useEffect(() => {
    setAiOnLeft(Math.random() < 0.5);
  }, [aiText, humanText]);

  const handleSelection = async (position: 'left' | 'right') => {
    if (showFeedback || !aiText || !humanText || isLoading) return;

    const selectedText = position === 'left'
      ? (aiOnLeft ? aiText.content : humanText.content)
      : (aiOnLeft ? humanText.content : aiText.content);
    
    const selectedAI = (position === 'left' && aiOnLeft) || (position === 'right' && !aiOnLeft);

    setIsCorrect(selectedAI);
    setFeedbackMessage(selectedAI ? 'Correct! That was AI-generated.' : 'Incorrect! That was human-written.');
    setShowFeedback(true);
    setShowFeedbackMessage(true);

    setTimeout(async () => {
      setShowFeedbackMessage(false);
      setShowFeedback(false);

      // Make the selection
      await onMakeSelection(selectedText, selectedAI);
    }, 1500);
  };

  if (!aiText || !humanText) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading texts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="AI or Human?" showScore score={score} />

      {/* Sticky Score Display */}
      <div className="sticky top-0 z-20 bg-gray-50 border-b border-gray-200 shadow-sm py-3">
        <Container>
          <ScoreDisplay
            score={score}
            total={totalRounds}
            current={currentRound}
            requiredCorrectAnswers={requiredCorrectAnswers}
          />
        </Container>
      </div>

      <Container>
        <h2 className="text-2xl font-bold text-center mb-6 mt-4">
          Which text was written by AI?
        </h2>

        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading next round...</p>
          </div>
        ) : (
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <TextOption
                text={aiOnLeft ? aiText.content : humanText.content}
                isAI={aiOnLeft}
                position="left"
                onSelect={() => handleSelection('left')}
                disabled={showFeedback}
              />
              <TextOption
                text={aiOnLeft ? humanText.content : aiText.content}
                isAI={!aiOnLeft}
                position="right"
                onSelect={() => handleSelection('right')}
                disabled={showFeedback}
              />
            </div>
            
            {/* Feedback message overlay */}
            {showFeedbackMessage && (
              <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                <FeedbackMessage
                  isCorrect={isCorrect}
                  message={feedbackMessage}
                />
              </div>
            )}
          </div>
        )}


        <div className="text-center text-gray-500 mt-4">
          <div>Round {currentRound} of {totalRounds}</div>
          <div className="text-sm mt-1">
            Need {Math.max(0, requiredCorrectAnswers - score)} more correct to win
          </div>
        </div>
      </Container>
    </div>
  );
};

export default GameScreen;
