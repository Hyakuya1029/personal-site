import { ReactNode } from 'react';

interface BubbleShellProps {
  children: ReactNode;
  className?: string;
  isHovered?: boolean;
  onClick?: () => void;
}

export default function BubbleShell({
  children,
  className = '',
  isHovered = false,
  onClick,
}: BubbleShellProps) {
  return (
    <div
      onClick={onClick}
      className={`
        w-full h-full
        bubble-card rounded-3xl md:rounded-full
        border border-white/85 dark:border-white/12
        transition-all duration-300 ease-out
        cursor-pointer select-none
        flex flex-col items-center justify-center p-4
        overflow-hidden
        ${isHovered ? 'ring-2 ring-sky-400/45' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
