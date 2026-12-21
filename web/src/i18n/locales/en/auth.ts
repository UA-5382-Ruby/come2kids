export const auth = {
  login: {
    pageTitle: 'Log in',
    title: 'Log in',
    subtitle: 'Glad to see you again!',
    emailLabel: 'Email',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    forgotPassword: 'Forgot password?',
    submit: 'Log in',
    noAccount: "Don't have an account yet?",
    registerLink: 'Sign up',
    errors: {
      invalidCredentialsTitle: 'Invalid email or password',
      invalidCredentialsDescription: 'Check your details and try again.',
      checkEmail: 'Check your email',
      checkPassword: 'Check your password',
      emailNotConfirmedTitle: 'Confirm your email',
      emailNotConfirmedDescription:
        "Your email {{email}} isn't confirmed yet. Follow the link in the email we sent you, or request a new one.",
      resendConfirmation: 'Resend email',
      resendingConfirmation: 'Sending...',
      resendCooldown: 'Resend again in {{seconds}}s',
      resendSuccess:
        "If this account still needs confirmation, we've sent a new email to {{email}}. It may take a few minutes.",
      resendError: 'Could not resend the email. Please try again later.',
      tooManyRequestsTitle: 'Too many login attempts',
      tooManyRequestsDescription: 'Please try again in a few minutes.',
      genericTitle: 'Could not log in',
    },
  },
} as const
