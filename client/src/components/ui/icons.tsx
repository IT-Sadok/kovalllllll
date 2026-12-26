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

export const StarIcon = icon(<path fill="currentColor" d="m8 1.5 2 4.2 4.6.6-3.4 3.2.9 4.6L8 11.8l-4.1 2.3.9-4.6L1.4 6.3 6 5.7Z" />, 0);
export const MinusIcon = icon(<path d="M3 8h10" />);
export const CheckIcon = icon(<path d="m3 8.5 3.2 3L13 4.5" />);
export const CrossIcon = icon(<path d="m4 4 8 8M12 4l-8 8" />);
export const PlusIcon = icon(<path d="M8 3v10M3 8h10" />);
export const QuestionIcon = icon(<path d="M5.5 5.8a2.5 2.5 0 1 1 3.6 2.3C8.3 8.5 8 9 8 9.8M8 12.5v.01" />);
export const WarningIcon = icon(<path d="M8 3v6M8 12.5v.01" />);
export const InfoIcon = icon(<path d="M8 7.5V11M8 5v.01M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z" />, 1.6);
export const SearchIcon = icon(<path d="M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10.3 10.3 14 14" />, 1.6);
export const CartIcon = icon(<path d="M1.5 2.5h1.8l1.7 8h7l1.5-5.5H4M6 13.5v.01M11 13.5v.01" />, 1.6);
export const ChatIcon = icon(<path d="M5 2.5h6a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H8.3L5 14.2v-2.7a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3ZM5.3 7v.01M8 7v.01M10.7 7v.01" />, 1.4);
export const CatalogIcon = icon(<path d="M3.2 2h2.6A1.2 1.2 0 0 1 7 3.2v2.6A1.2 1.2 0 0 1 5.8 7H3.2A1.2 1.2 0 0 1 2 5.8V3.2A1.2 1.2 0 0 1 3.2 2ZM10.2 2h2.6A1.2 1.2 0 0 1 14 3.2v2.6A1.2 1.2 0 0 1 12.8 7h-2.6A1.2 1.2 0 0 1 9 5.8V3.2A1.2 1.2 0 0 1 10.2 2ZM3.2 9h2.6A1.2 1.2 0 0 1 7 10.2v2.6A1.2 1.2 0 0 1 5.8 14H3.2A1.2 1.2 0 0 1 2 12.8v-2.6A1.2 1.2 0 0 1 3.2 9ZM10.2 9h2.6a1.2 1.2 0 0 1 1.2 1.2v2.6a1.2 1.2 0 0 1-1.2 1.2h-2.6A1.2 1.2 0 0 1 9 12.8v-2.6A1.2 1.2 0 0 1 10.2 9Z" />, 1.4);
export const QuadIcon = icon(<path d="M5.7 3.6a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM14.5 3.6a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM5.7 12.4a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM14.5 12.4a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM5.1 5.1l5.8 5.8M10.9 5.1l-5.8 5.8" />, 1.4);
export const BookmarkIcon = icon(<path d="M4 2.2h8a.8.8 0 0 1 .8.8v11L8 10.8 3.2 14V3a.8.8 0 0 1 .8-.8Z" />, 1.4);
export const BoxIcon = icon(<path d="M8 1.8 13.8 4.8v6.4L8 14.2l-5.8-3V4.8ZM2.2 4.8 8 7.8l5.8-3M8 7.8v6.4M5.1 3.3l5.8 3" />, 1.4);
export const LogoutIcon = icon(<path d="M6.5 2.5h-3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3M10 5l3 3-3 3M13 8H6" />, 1.4);
export const TrashIcon = icon(<path d="M2.8 4.3h10.4M6 4.3V2.5h4v1.8M4 4.3l.6 9.2h6.8l.6-9.2M6.7 7v4M9.3 7v4" />, 1.4);
export const UserIcon = icon(<path d="M11 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />, 1.4);
export const AdminIcon = icon(<path d="M2 4.5h6M12 4.5h2M2 11.5h2M8 11.5h6M11.9 4.5a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0ZM7.9 11.5a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0Z" />, 1.4);
export const OverviewIcon = icon(<path d="M2 13.5V8M6 13.5V3M10 13.5V6.5M14 13.5V10" />, 1.6);
export const MotorIcon = icon(<path d="M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM9.8 8a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM8 2v4.2M8 9.8V14M2 8h4.2M9.8 8H14" />, 1.4);
export const WarehouseIcon = icon(<path d="M2 14V6l6-3.5L14 6v8M4.8 14V8.5h6.4V14M4.8 11.2h6.4" />, 1.4);
export const ImportIcon = icon(<path d="M8 2v7.5M4.8 6.5 8 9.7l3.2-3.2M2.5 11v2.5h11V11" />, 1.4);
export const ChevronDownIcon = icon(<path d="m4 6 4 4 4-4" />, 1.8);
