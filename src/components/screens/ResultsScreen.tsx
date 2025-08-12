import React from 'react';
import Container from '../common/Container';
import Header from '../layout/Header';
import Button from '../common/Button';
import { UserSelection } from '../../types';

interface ResultsScreenProps {
  score: number;
  totalPairs: number;
  userSelections: UserSelection[];
  onPlayAgain: () => void;
}

const ResultsScreen: React.FC<ResultsScreenProps> = ({
  score,
  totalPairs,
  userSelections,
  onPlayAgain,
}) => {
  // Calculate accuracy percentage
  const accuracy = totalPairs > 0 ? Math.round((score / totalPairs) * 100) : 0;
  
  // Determine performance message based on accuracy
  const getPerformanceMessage = () => {
    if (accuracy >= 90) return "Amazing! You're an expert at spotting AI text!";
    if (accuracy >= 70) return "Great job! You have a good eye for AI-generated content.";
    if (accuracy >= 50) return "Not bad! With practice, you'll get even better at identifying AI text.";
    return "It's tricky! AI text can be hard to spot. Keep practicing!";
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="Results" />
      
      <Container maxWidth="md" className="py-12">
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Your Results
            </h1>
            <p className="text-gray-600">
              Here's how well you did at identifying AI-generated text
            </p>
          </div>
          
          <div className="flex justify-center mb-8">
            <div className="w-48 h-48 rounded-full bg-primary-100 flex items-center justify-center">
              <div className="text-center">
                <div className="text-5xl font-bold text-primary-600">{accuracy}%</div>
                <div className="text-sm text-primary-800 mt-1">Accuracy</div>
              </div>
            </div>
          </div>
          
          <div className="text-center mb-8">
            <div className="text-4xl font-bold text-gray-900 mb-2">
              {score} / {totalPairs}
            </div>
            <p className="text-gray-600">
              Correct answers
            </p>
          </div>
          
          <div className="text-center mb-8">
            <p className="text-xl text-gray-800">
              {getPerformanceMessage()}
            </p>
          </div>
          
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
          <Button
            onClick={onPlayAgain}
            variant="primary"
            size="large"
          >
            Play Again
          </Button>
        </div>
      </Container>
    </div>
  );
};

export default ResultsScreen;