import React from 'react';
import Skeleton from './Skeleton.jsx';

export const StatCard = ({
  title,
  value,
  subtitle,
  icon,
  isLoading = false,
  isError = false,
  errorText = 'Error loading',
  className = '',
}) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md hover:border-slate-300 ${className}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-slate-600 tracking-wide">{title}</span>
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-brand-teal-50 text-brand-teal flex items-center justify-center">
            {icon}
          </div>
        )}
      </div>

      <div className="my-2">
        {isLoading ? (
          <Skeleton className="h-9 w-24 rounded-lg my-1" />
        ) : isError ? (
          <span className="text-sm text-red-500 font-medium">{errorText}</span>
        ) : (
          <span className="text-3xl font-bold tracking-tight text-slate-900 font-mono">
            {value !== undefined && value !== null ? Number(value).toLocaleString() : '0'}
          </span>
        )}
      </div>

      {subtitle && (
        <span className="text-xs text-slate-500 font-normal mt-1">{subtitle}</span>
      )}
    </div>
  );
};

export default StatCard;
