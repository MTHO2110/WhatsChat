import React from 'react';
import { useWhatsAppTheme } from '../../theme/WhatsAppTheme';
import './WhatsAppLoadingColumn.css';

/**
 * Loading state: column of shimmer placeholders (aligned with Android WhatsAppLoadingColumn).
 * Uses theme background as base and a light highlight for shimmer, fillMaxSize + LazyColumn of WhatsAppShimmer.
 *
 * @param itemCount Number of shimmer rows (default 10).
 * @param className Optional extra class names.
 */
interface WhatsAppLoadingColumnProps {
  itemCount?: number;
  className?: string;
}

const DEFAULT_ITEM_COUNT = 10;

const WhatsAppLoadingColumn: React.FC<WhatsAppLoadingColumnProps> = ({
  itemCount = DEFAULT_ITEM_COUNT,
  className = '',
}) => {
  const { colors } = useWhatsAppTheme();

  return (
    <div
      className={`whatsapp-loading-column ${className}`.trim()}
      style={
        {
          '--shimmer-base': colors.appBackground,
          '--shimmer-highlight': 'rgba(255, 255, 255, 0.4)',
        } as React.CSSProperties
      }
    >
      {Array.from({ length: itemCount }, (_, i) => (
        <div key={i} className="whatsapp-loading-column__shimmer" />
      ))}
    </div>
  );
};

export default WhatsAppLoadingColumn;
