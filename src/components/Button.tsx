import React from 'react';
import { SpinnerIcon } from './Icons';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  isLoading = false,
  className = '',
  type = 'button',
  disabled,
  ...props
}) => {
  const baseStyle = 'px-4 py-2 rounded-xl font-mono font-bold text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center';
  
  const variants = {
    primary: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md active:scale-95 transition-all duration-150',
    secondary: 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 active:scale-95 transition-all duration-150',
    danger: 'bg-rose-950/30 border border-rose-900/40 text-rose-400 hover:bg-rose-950/60 hover:text-rose-200 active:scale-95 transition-all duration-150',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`${baseStyle} ${variants[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <SpinnerIcon className="-ml-1 mr-2 h-4 w-4" />
          Loading...
        </>
      ) : children}
    </button>
  );
};
