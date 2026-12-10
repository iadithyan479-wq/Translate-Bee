import React from 'react';

export interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  shape?: 'capsule' | 'sheet' | 'card' | 'panel';
  elevated?: boolean;
  interactive?: boolean;
  children: React.ReactNode;
}

const SHAPE_CLASSES: Record<NonNullable<GlassSurfaceProps['shape']>, string> = {
  capsule: 'rounded-full',
  sheet: 'rounded-t-[32px] sm:rounded-[32px]',
  card: 'rounded-[28px]',
  panel: 'rounded-[24px]',
};

/**
 * Floating control-layer Liquid Glass surface.
 * Uses live backdrop blur, specular inner rim highlight, and soft elevation shadow.
 * Never stack GlassSurface inside another GlassSurface; interior controls must remain solid.
 */
export const GlassSurface = React.forwardRef<HTMLDivElement, GlassSurfaceProps>(
  ({ shape = 'panel', elevated = false, interactive = false, className = '', children, ...rest }, ref) => {
    return (
      <div
        ref={ref}
        className={[
          'liquid-glass',
          elevated ? 'liquid-glass-elevated' : '',
          interactive ? 'liquid-glass-interactive' : '',
          SHAPE_CLASSES[shape],
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {children}
      </div>
    );
  }
);

GlassSurface.displayName = 'GlassSurface';
