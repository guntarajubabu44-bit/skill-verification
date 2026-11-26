import React from 'react';

export const Badge = ({
  children,
  variant = 'info',
  size = 'md',
  className = '',
  dot = false,
  ...props
}) => {
  const variantStyles = {
    routine: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    urgent: 'bg-amber-50 text-amber-700 border-amber-200',
    emergency: 'bg-red-50 text-red-700 border-red-200 animate-pulse',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    info: 'bg-sky-50 text-sky-700 border-sky-200',
    teal: 'bg-brand-teal-50 text-brand-teal-700 border-brand-teal-200',
    orange: 'bg-brand-orange-50 text-brand-orange-700 border-brand-orange-200',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    suppressed: 'bg-purple-50 text-purple-700 border-purple-200',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5',
  };

  const dotColors = {
    routine: 'bg-emerald-500',
    urgent: 'bg-amber-500',
    emergency: 'bg-red-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    info: 'bg-sky-500',
    teal: 'bg-brand-teal',
    orange: 'bg-brand-orange',
    neutral: 'bg-slate-500',
    suppressed: 'bg-purple-500',
  };

  return (
    <span
      className={`inline-flex items-center font-medium border rounded-full ${
        sizeStyles[size]
      } ${variantStyles[variant] || variantStyles.info} ${className}`}
      {...props}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 mr-1.5 rounded-full ${
            dotColors[variant] || 'bg-current'
          }`}
        />
      )}
      {children}
    </span>
  );
};

export default Badge;
