import React, { useState, useEffect, useRef } from 'react';
import Container from '../common/Container';
import Header from '../layout/Header';
import ScoreDisplay from '../game/ScoreDisplay';
import TextOption from '../game/TextOption';
import FeedbackMessage from '../game/FeedbackMessage';
import Button from '../common/Button';
import { TextPair } from '../../types';

interface GameScreenProps {
  currentPair: TextPair | undefined;
  currentIndex: number;
  totalPairs: number;
  score: number;
  onMakeGuess: (selectedAI: boolean) => boolean;
  onFinish: () => void;
}

const GameScreen: React.FC<GameScreenProps> = ({
  currentPair,
  currentIndex,
  totalPairs,
  score,
  onMakeGuess,
  onFinish,
}) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [showFeedbackMessage, setShowFeedbackMessage] = useState(false); // NEW STATE
  const [isCorrect, setIsCorrect] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [aiOnLeft, setAiOnLeft] = useState(false);
  const [pendingSelection, setPendingSelection] = useState<'left' | 'right' | null>(null);

  const latestIndexRef = useRef(currentIndex);
  useEffect(() => {
    latestIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    setAiOnLeft(Math.random() < 0.5);
  }, [currentPair]);

  const handleSelection = (position: 'left' | 'right') => {
    if (showFeedback || !currentPair) return;

    // Use a local variable to capture the selection
    const selectedAI = (position === 'left' && aiOnLeft) || (position === 'right' && !aiOnLeft);

    setIsCorrect(selectedAI);
    setFeedbackMessage(selectedAI ? 'Correct' : 'Incorrect');
    setShowFeedback(true);
    setShowFeedbackMessage(true);

    setTimeout(() => {
      setShowFeedbackMessage(false);
      setShowFeedback(false);

      // Now advance the game by calling onMakeGuess with the captured value
      onMakeGuess(selectedAI);
    }, 900);
  };

  if (!currentPair) return null;

  const gameFinished = currentIndex === totalPairs - 1;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="AI or Human?" showScore score={score} />

      <Container>
        <ScoreDisplay
          score={score}
          total={totalPairs}
          current={currentIndex + 1}
        />

        {/* Reserve space for feedback message */}
        <div className="mb-5 flex justify-center items-center" style={{ minHeight: 40 }}>
          {showFeedbackMessage && (
            <FeedbackMessage
              isCorrect={isCorrect}
              message={feedbackMessage}
            />
          )}
        </div>

        <h2 className="text-2xl font-bold text-center mb-6">
          Which text was written by AI?
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <TextOption
            text={aiOnLeft ? currentPair.aiText : currentPair.humanText}
            isAI={aiOnLeft}
            position="left"
            onSelect={() => handleSelection('left')}
            disabled={showFeedback || gameFinished}
          />
          <TextOption
            text={aiOnLeft ? currentPair.humanText : currentPair.aiText}
            isAI={!aiOnLeft}
            position="right"
            onSelect={() => handleSelection('right')}
            disabled={showFeedback || gameFinished}
          />
        </div>

        {/* Hide category and extra space when game is finished */}
        {!gameFinished && (
          <>
            <div className="mt-8 text-center text-gray-600">
              <p>Category: {currentPair.category}</p>
            </div>
            <div className="mb-8" />
          </>
        )}

        {/* Show See Results button after last question is answered */}
        {gameFinished && (
          <div className="mt-8 text-center">
            <Button onClick={onFinish} variant="primary">
              See Results
            </Button>
          </div>
        )}
      </Container>
    </div>
  );
};

export default GameScreen;
