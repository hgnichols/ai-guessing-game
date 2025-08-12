import React, { useState } from 'react';
import { TextOptionProps } from '../../types';
import Card from '../common/Card';

const TextOption: React.FC<TextOptionProps> = ({
  text,
  isAI,
  position,
  onSelect,
  disabled,
}) => {
  const [clicked, setClicked] = useState(false);
  
  const handleClick = () => {
    if (disabled) return;
    
    // Visual feedback - show clicked state
    setClicked(true);
    
    // Delay calling onSelect until after the visual feedback animation
    setTimeout(() => {
      // Call the onSelect handler after showing visual feedback
      onSelect(isAI);
      
      // Reset clicked state
      setClicked(false);
    }, 500); // Longer delay to ensure visual feedback is noticeable
  };
  
  return (
    <Card
      onClick={handleClick}
      disabled={disabled}
      className={`h-full flex flex-col transition-all duration-200 ${
        clicked ? 'bg-primary-50 scale-95 ring-2 ring-primary-500' : ''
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
      
      {/* No button needed since the entire card is clickable */}
    </Card>
  );
};

export default TextOption;