/**
 * Maps Supabase auth errors to user-friendly messages
 */
export function getAuthErrorMessage(error: Error | string | unknown): string {
  const message = typeof error === 'string' ? error : error instanceof Error ? error.message : 'Unknown error';
  const lowerMessage = message.toLowerCase();

  // Email not confirmed
  if (lowerMessage.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in. Check your inbox for the confirmation link.';
  }

  // Invalid login credentials
  if (lowerMessage.includes('invalid login credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }

  // User not found
  if (lowerMessage.includes('user not found')) {
    return 'No account found with this email. Please sign up to create an account.';
  }

  // Email already registered
  if (lowerMessage.includes('user already registered') || lowerMessage.includes('already registered')) {
    return 'An account with this email already exists. Please log in instead.';
  }

  // Weak password
  if (lowerMessage.includes('password') && (lowerMessage.includes('weak') || lowerMessage.includes('should be at least'))) {
    return 'Password is too weak. Please use a stronger password (at least 6 characters).';
  }

  // Invalid email
  if (lowerMessage.includes('invalid email') || lowerMessage.includes('email') && lowerMessage.includes('invalid')) {
    return 'Please enter a valid email address.';
  }

  // Rate limit
  if (lowerMessage.includes('rate limit') || lowerMessage.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }

  // Network errors
  if (lowerMessage.includes('network') || lowerMessage.includes('fetch') || lowerMessage.includes('connection')) {
    return 'Network error. Please check your internet connection and try again.';
  }

  // Default: return original message if it's reasonably short, otherwise generic message
  if (message.length <= 100) {
    return message;
  }

  return 'An error occurred. Please try again.';
}
