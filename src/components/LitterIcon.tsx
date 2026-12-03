import { forwardRef } from 'react';
import { Cat, type LucideProps } from 'lucide-react';

export const LitterIcon = forwardRef<SVGSVGElement, LucideProps>(
  ({ size = 24, strokeWidth = 2, ...props }, ref) => (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      aria-hidden="true"
      {...props}
    >
      <Cat x={5} y={0} width={14} height={14} strokeWidth={strokeWidth} />
      {[0, 8, 16].map(x => (
        <Cat key={x} x={x} y={15} width={8} height={8} strokeWidth={strokeWidth} />
      ))}
    </svg>
  ),
);

LitterIcon.displayName = 'LitterIcon';