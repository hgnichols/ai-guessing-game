import React from 'react';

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
            Score: {score}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;