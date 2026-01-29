import React from 'react';
import { useWhatsAppTheme } from '../../theme/WhatsAppTheme';
import './WhatsAppLoadingIndicator.css';

/**
 * Circular loading indicator (aligned with Android WhatsAppLoadingIndicator).
 * CircularProgressIndicator with GREEN450 (primary accent).
 *
 * @param className Optional extra class names.
 * @param size Optional size in pixels (default 40).
 */
interface WhatsAppLoadingIndicatorProps {
  className?: string;
  size?: number;
}

const DEFAULT_SIZE = 40;

const WhatsAppLoadingIndicator: React.FC<WhatsAppLoadingIndicatorProps> = ({
  className = '',
  size = DEFAULT_SIZE,
}) => {
  const { colors } = useWhatsAppTheme();

  return (
    <div
      className={`whatsapp-loading-indicator ${className}`.trim()}
      style={
        {
          '--indicator-color': colors.primaryAccent,
          '--indicator-size': `${size}px`,
        } as React.CSSProperties
      }
      role="status"
      aria-label="Loading"
    />
  );
};

export default WhatsAppLoadingIndicator;
