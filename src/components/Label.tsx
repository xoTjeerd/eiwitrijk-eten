import React from 'react';

interface LabelProps {
  children: React.ReactNode;
  className?: string;
}

export function Label({ children, className = '' }: LabelProps) {
  return (
    <span
      className={`text-[10px] font-semibold tracking-widest uppercase font-montserrat ${className}`}
      style={{ color: '#8C8782' }}
    >
      {children}
    </span>
  );
}
