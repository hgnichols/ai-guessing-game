import React, { useState, useEffect } from 'react';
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
  const [isCorrect, setIsCorrect] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [aiOnLeft, setAiOnLeft] = useState(false);
  
  // Randomly determine which side shows the AI text when the pair changes
  useEffect(() => {
    setAiOnLeft(Math.random() < 0.5);
    setShowFeedback(false);
  }, [currentPair]);
  
  // Handle when the user makes a selection
  const handleSelection = (position: 'left' | 'right') => {
    if (showFeedback || !currentPair) return;
    
    const selectedAI = (position === 'left' && aiOnLeft) || (position === 'right' && !aiOnLeft);
    const correct = onMakeGuess(selectedAI);
    
    setIsCorrect(correct);
    
    if (correct) {
      setFeedbackMessage('Correct! You identified the AI text.');
    } else {
      setFeedbackMessage('Incorrect. The other text was written by AI.');
    }
    
    setShowFeedback(true);
    
    // Simply show feedback for a fixed duration, then move to the next question
    setTimeout(() => {
      setShowFeedback(false);
      
      // Small delay before moving to the next question or finishing
      setTimeout(() => {
        if (currentIndex === totalPairs - 1) {
          onFinish();
        }
      }, 100);
    }, 2000);
  };
  
  if (!currentPair) return null;
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="AI or Human?" showScore score={score} />
      
      <Container>
        <ScoreDisplay
          score={score}
          total={totalPairs}
          current={currentIndex + 1}
        />
        
        <h2 className="text-2xl font-bold text-center mb-8">
          Which text was written by AI?
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <TextOption
            text={aiOnLeft ? currentPair.aiText : currentPair.humanText}
            isAI={aiOnLeft}
            position="left"
            onSelect={() => handleSelection('left')}
            disabled={showFeedback}
          />
          
          <TextOption
            text={aiOnLeft ? currentPair.humanText : currentPair.aiText}
            isAI={!aiOnLeft}
            position="right"
            onSelect={() => handleSelection('right')}
            disabled={showFeedback}
          />
        </div>
        
        {/* Feedback message with fixed position to prevent layout shifts */}
        {showFeedback && (
          <div className="mb-8 fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 w-full max-w-md">
            <FeedbackMessage
              isCorrect={isCorrect}
              message={feedbackMessage}
            />
          </div>
        )}
        
        <div className="mt-8 text-center text-gray-600">
          <p>Category: {currentPair.category}</p>
        </div>
        
        {currentIndex === totalPairs - 1 && showFeedback && (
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