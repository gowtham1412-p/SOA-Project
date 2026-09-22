import React from 'react';

const LoadingSpinner = ({ message = 'Loading Starlight Stays...', size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6 border-2',
    md: 'w-10 h-10 border-3',
    lg: 'w-16 h-16 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-3">
      <div
        className={`${sizeClasses[size] || sizeClasses.md} border-amber-400 border-t-transparent rounded-full animate-spin`}
        role="status"
        aria-label="loading"
      />
      {message && (
        <p className="text-sm font-medium text-slate-500 tracking-wider uppercase">
          {message}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
