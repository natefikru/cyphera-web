/**
 * Custom error class for ActaLink-related errors
 */
export class ActaLinkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ActaLinkError';
  }
}
