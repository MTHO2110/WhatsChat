import React, { ReactNode } from 'react';
import { useWhatsAppTheme } from '../../theme/WhatsAppTheme';
import './Background.css';

/**
 * Main background for the app (aligned with Android WhatsAppCloneBackground).
 * Uses theme to set the background color on a full-size container.
 *
 * @param className Optional extra class names.
 * @param children Content to render inside the background.
 */
interface BackgroundProps {
  className?: string;
  children?: ReactNode;
}

const Background: React.FC<BackgroundProps> = ({ className = '', children }) => {
  const { colors } = useWhatsAppTheme();

  return (
    <div
      className={`whatsapp-background ${className}`.trim()}
      style={{ backgroundColor: colors.appBackground }}
    >
      {children}
    </div>
  );
};

export default Background;
