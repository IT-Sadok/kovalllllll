import React from 'react';

const toneClasses = {
  success: 'bg-fit text-ink',
  error: 'bg-alert text-white',
  message: 'bg-pale text-brand',
};

interface ToastIconProps {
  tone: keyof typeof toneClasses;
  children: React.ReactNode;
}

const ToastIcon: React.FC<ToastIconProps> = ({ tone, children }) => (
  <span className={`w-7 h-7 shrink-0 flex items-center justify-center rounded-full ${toneClasses[tone]}`}>{children}</span>
);

export default ToastIcon;
