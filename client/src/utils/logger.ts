/**
 * Logger Service - Centralized logging utility
 * Similar to StreamLogInitializer in Android, but for web
 * Provides structured logging with levels and environment-based filtering
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4,
}

class Logger {
  private minPriority: LogLevel;
  private isDevelopment: boolean;

  constructor() {
    // In development, show all logs. In production, only show WARN and ERROR
    this.isDevelopment = process.env.NODE_ENV === 'development' || 
                         process.env.REACT_APP_ENV === 'development';
    this.minPriority = this.isDevelopment ? LogLevel.DEBUG : LogLevel.WARN;
  }

  /**
   * Set minimum log level
   */
  setMinPriority(level: LogLevel) {
    this.minPriority = level;
  }

  /**
   * Check if a log level should be displayed
   */
  private shouldLog(level: LogLevel): boolean {
    return level >= this.minPriority;
  }

  /**
   * Format log message with timestamp and level
   */
  private formatMessage(level: string, message: string, ...args: any[]): string {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level}]`;
    
    if (args.length > 0) {
      return `${prefix} ${message} ${JSON.stringify(args, null, 2)}`;
    }
    return `${prefix} ${message}`;
  }

  /**
   * Debug log - detailed information for debugging
   */
  debug(message: string, ...args: any[]) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(this.formatMessage('DEBUG', message, ...args));
    }
  }

  /**
   * Info log - general information
   */
  info(message: string, ...args: any[]) {
    if (this.shouldLog(LogLevel.INFO)) {
      console.info(this.formatMessage('INFO', message, ...args));
    }
  }

  /**
   * Warn log - warning messages
   */
  warn(message: string, ...args: any[]) {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(this.formatMessage('WARN', message, ...args));
    }
  }

  /**
   * Error log - error messages
   */
  error(message: string, ...args: any[]) {
    if (this.shouldLog(LogLevel.ERROR)) {
      console.error(this.formatMessage('ERROR', message, ...args));
    }
  }

  /**
   * Log chat-specific events
   */
  chat(event: string, data?: any) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.log(`[CHAT] ${event}`, data || '');
    }
  }

  /**
   * Log socket connection events
   */
  socket(event: string, data?: any) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.log(`[SOCKET] ${event}`, data || '');
    }
  }

  /**
   * Log API requests/responses
   */
  api(method: string, url: string, data?: any) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.log(`[API] ${method} ${url}`, data || '');
    }
  }

  /**
   * Group related logs together
   */
  group(label: string) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.group(label);
    }
  }

  /**
   * End a log group
   */
  groupEnd() {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.groupEnd();
    }
  }

  /**
   * Log with custom styling (for important messages)
   */
  styled(message: string, style: string = 'color: #25d366; font-weight: bold') {
    if (this.shouldLog(LogLevel.INFO)) {
      console.log(`%c${message}`, style);
    }
  }
}

// Export singleton instance
export const logger = new Logger();

// Export convenience functions
export const logDebug = (message: string, ...args: any[]) => logger.debug(message, ...args);
export const logInfo = (message: string, ...args: any[]) => logger.info(message, ...args);
export const logWarn = (message: string, ...args: any[]) => logger.warn(message, ...args);
export const logError = (message: string, ...args: any[]) => logger.error(message, ...args);
export const logChat = (event: string, data?: any) => logger.chat(event, data);
export const logSocket = (event: string, data?: any) => logger.socket(event, data);
export const logApi = (method: string, url: string, data?: any) => logger.api(method, url, data);

export default logger;
