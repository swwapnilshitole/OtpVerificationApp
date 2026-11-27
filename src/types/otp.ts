/**
 * Shared types for the OTP Verification feature.
 *
 * Keeping these in one place lets the same screen/components be reused
 * across every flow that needs OTP confirmation (login, payment, passcode
 * reset, ...) without duplicating markup or business logic.
 */

/** Every product flow that can trigger an OTP challenge. */
export type OtpPurpose = 'login' | 'payment' | 'passcode';

/** Copy & labels that change depending on why the OTP screen was shown. */
export interface OtpFlowConfig {
  title: string;
  subtitle: string;
  verifyButtonLabel: string;
  successMessage: string;
}

/** Maps each purpose to its copy. Extend this when a new flow is added. */
export const OTP_FLOW_CONFIG: Record<OtpPurpose, OtpFlowConfig> = {
  login: {
    title: 'Verify your identity',
    subtitle: 'Enter the 4-digit code sent to {target} to finish signing in.',
    verifyButtonLabel: 'Verify & Sign In',
    successMessage: 'You have been signed in successfully.',
  },
  payment: {
    title: 'Confirm your payment',
    subtitle:
      'Enter the 4-digit code sent to {target} to authorize this payment.',
    verifyButtonLabel: 'Verify & Pay',
    successMessage: 'Payment authorized successfully.',
  },
  passcode: {
    title: 'Reset your passcode',
    subtitle: 'Enter the 4-digit code sent to {target} to reset your passcode.',
    verifyButtonLabel: 'Verify & Continue',
    successMessage: 'Passcode reset successfully.',
  },
};

/** Props accepted by the reusable OTP verification screen. */
export interface OtpVerificationScreenProps {
  /** Which flow is requesting verification; drives copy + button label. */
  purpose: OtpPurpose;
  /** Destination the code was sent to, already masked, e.g. "+974 •••• 4821". */
  maskedTarget: string;
  /** Number of OTP digits. Defaults to 4 per the acceptance criteria. */
  length?: number;
  /** How long (seconds) the user must wait before they can resend. */
  resendCooldownSeconds?: number;
  /** How many wrong attempts are allowed before the form locks. */
  maxAttempts?: number;
  /** Called once the backend confirms the OTP is correct. */
  onVerifySuccess?: (otp: string) => void;
  /** Called when the user taps "Resend OTP". */
  onResend?: () => void;
}

/** Props accepted by the reusable row of OTP input boxes. */
export interface OtpInputBoxesProps {
  /** Number of boxes to render. */
  length: number;
  /** Current digits, one character (or '') per box. */
  value: string[];
  /** Called with the full updated digits array whenever it changes. */
  onChange: (next: string[]) => void;
  /** Called once every box has a digit filled in. */
  onComplete?: (code: string) => void;
  /** Disables all boxes, e.g. while a verify request is in flight. */
  disabled?: boolean;
  /** Renders every box with an error (red) border. */
  hasError?: boolean;
}
