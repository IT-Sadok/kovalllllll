import React from 'react';

const icon = (path: React.ReactNode, strokeWidth = 2) => {
  const Icon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {path}
    </svg>
  );
  return Icon;
};

export const CheckIcon = icon(<path d="m3 8.5 3.2 3L13 4.5" />);
export const CrossIcon = icon(<path d="m4 4 8 8M12 4l-8 8" />);
export const PlusIcon = icon(<path d="M8 3v10M3 8h10" />);
export const QuestionIcon = icon(<path d="M5.5 5.8a2.5 2.5 0 1 1 3.6 2.3C8.3 8.5 8 9 8 9.8M8 12.5v.01" />);
export const WarningIcon = icon(<path d="M8 3v6M8 12.5v.01" />);
export const InfoIcon = icon(<path d="M8 7.5V11M8 5v.01M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z" />, 1.6);
export const SearchIcon = icon(<path d="M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10.3 10.3 14 14" />, 1.6);
export const CartIcon = icon(<path d="M1.5 2.5h1.8l1.7 8h7l1.5-5.5H4M6 13.5v.01M11 13.5v.01" />, 1.6);
