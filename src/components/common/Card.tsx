import React from 'react';

interface CardProps {
  children: React.ReactNode;
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  className?: string;
  highlight?: 'correct' | 'incorrect' | 'none';
}

const Card: React.FC<CardProps> = ({
  children,
  onClick,
  selected = false,
  disabled = false,
  className = '',
  highlight = 'none',
}) => {
  // Base classes
  const baseClasses = 'rounded-lg shadow-md p-6 transition-all duration-200';
  
  // Interactive classes
  const interactiveClasses = onClick && !disabled
    ? 'cursor-pointer hover:shadow-lg transform hover:-translate-y-1'
    : '';
  
  // Selected classes
  const selectedClasses = selected
    ? 'ring-2 ring-primary-500 ring-opacity-50'
    : '';
  
  // Disabled classes
  const disabledClasses = disabled
    ? 'opacity-50 cursor-not-allowed'
    : '';
  
  // Highlight classes
  const highlightClasses = {
    none: '',
    correct: 'bg-green-50 border border-green-200',
    incorrect: 'bg-red-50 border border-red-200',
  };
  
  // Combine all classes
  const cardClasses = `
    ${baseClasses}
    ${interactiveClasses}
    ${selectedClasses}
    ${disabledClasses}
    ${highlightClasses[highlight]}
    ${className}
  `;
  
  return (
    <div
      className={cardClasses}
      onClick={!disabled && onClick ? onClick : undefined}
    >
      {children}
    </div>
  );
};

export default Card;