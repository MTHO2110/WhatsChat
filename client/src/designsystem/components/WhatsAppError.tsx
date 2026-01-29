import React from 'react';
import { useWhatsAppTheme } from '../../theme/WhatsAppTheme';
import './WhatsAppError.css';

/**
 * Error state display (aligned with Android WhatsAppError).
 * Shows an error message with theme tertiary color and body typography.
 *
 * @param message Optional message; defaults to "Something went wrong".
 * @param className Optional extra class names.
 * @param fillSize If true, fills available space (like Modifier.fillMaxSize).
 */
interface WhatsAppErrorProps {
  message?: string;
  className?: string;
  fillSize?: boolean;
}

const DEFAULT_MESSAGE = 'Something went wrong';

const WhatsAppError: React.FC<WhatsAppErrorProps> = ({
  message = DEFAULT_MESSAGE,
  className = '',
  fillSize = true,
}) => {
  const { colors } = useWhatsAppTheme();

  return (
    <div
      className={`whatsapp-error ${fillSize ? 'whatsapp-error-fill' : ''} ${className}`.trim()}
      style={{ color: colors.textSecondary }}
    >
      {message}
    </div>
  );
};

export default WhatsAppError;
