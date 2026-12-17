import { he } from '../i18n/he';
import { ApiError } from './api';

/** Map server/client error codes to Hebrew UI messages. */
export function authErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'email_not_verified':
        return he.profile.emailNotVerified;
      case 'wrong_credentials':
        return he.profile.wrongCredentials;
      case 'email_taken':
        return he.profile.emailTaken;
      case 'too_many_attempts':
        return he.profile.tooManyAttempts;
      case 'two_factor_invalid':
        return he.profile.twoFactorInvalid;
      case 'password_too_short':
        return he.profile.passwordTooShort;
      case 'email_invalid':
        return he.profile.emailInvalid;
      case 'name_invalid':
        return he.profile.nameInvalid;
      case 'picture_too_large':
        return he.profile.pictureTooLarge;
      case 'token_invalid':
        return he.profile.verifyFailed;
      case 'unauthorized':
        return he.profile.wrongCredentials;
      default:
        return he.profile.serverUnavailable;
    }
  }
  return he.profile.serverUnavailable;
}
