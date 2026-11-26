import React from 'react';

export const Skeleton = ({
  className = '',
  variant = 'rectangular', // 'text', 'circular', 'rectangular'
  ...props
}) => {
  const variantStyles = {
    text: 'h-4 w-full rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-xl',
  };

  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-slate-200/80 ${variantStyles[variant]} ${className}`}
      {...props}
    />
  );
};

export default Skeleton;
