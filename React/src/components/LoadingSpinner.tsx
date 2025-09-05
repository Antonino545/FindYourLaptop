import React from 'react';

const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center min-h-[120px]">
    <div className="w-8 h-8 border-2 border-zinc-300 border-t-blue-400 rounded-full animate-spin shadow-sm" role="status" aria-label="Loading" />
  </div>
);

export default LoadingSpinner;
