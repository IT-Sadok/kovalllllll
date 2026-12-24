import React from 'react';

interface ToastMessageProps {
  title: string;
  detail?: string;
  /** A link or a button. */
  action?: React.ReactNode;
}

const ToastMessage: React.FC<ToastMessageProps> = ({ title, detail, action }) => (
  <div className="w-full flex items-center gap-3">
    <div className="flex-1 min-w-0">
      <p className="wrap-anywhere">{title}</p>
      {detail && <p className="line-clamp-2 wrap-anywhere text-sm font-normal text-line">{detail}</p>}
    </div>
    {action && (
      <span className="shrink-0 text-sm font-bold text-fit [&>*]:rounded-sm [&>*]:cursor-pointer [&>*]:hover:underline">{action}</span>
    )}
  </div>
);

export default ToastMessage;
