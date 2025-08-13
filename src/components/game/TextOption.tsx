import React from 'react';
import { TextOptionProps } from '../../types';
import Card from '../common/Card';

const TextOption: React.FC<TextOptionProps> = ({
  text,
  isAI,
  position,
  onSelect,
  disabled,
}) => {
  // Simple click handler without delays or state
  const handleClick = () => {
    if (disabled) return;
    onSelect(isAI);
  };
  
  return (
    <Card
      onClick={handleClick}
      disabled={disabled}
      className={`h-full flex flex-col hover:shadow-lg ${
        disabled ? 'opacity-70' : 'hover:bg-gray-50'
      }`}
    >
      <div className="mb-4">
        <span className="inline-block px-2 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-800">
          Option {position === 'left' ? 'A' : 'B'}
        </span>
      </div>
      
      <div className="flex-grow">
        <p className="text-gray-700 leading-relaxed">
          {text}
        </p>
      </div>
      
      <div className="mt-4 pt-4 border-t border-gray-100">
        {/* No status text here */}
      </div>
    </Card>
  );
};

export default TextOption;