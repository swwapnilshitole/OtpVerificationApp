/**
 * Mock OTP API.
 *
 * A real app would call a backend here. We simulate network latency so the
 * UI's loading/disabled states are exercised the same way they would be in
 * production, and we log the submitted code as required by the assignment.
 */

const VERIFY_DELAY_MS = 1200;
const RESEND_DELAY_MS = 800;
const VALID_OTP = '1234';

/**
 * "Verifies" an OTP against the mock backend.
 * Resolves for the single valid demo code ("1234") and rejects with a
 * user-friendly message for anything else, mirroring how a real API would
 * distinguish between "wrong code" and other failures.
 */
export function verifyOtp(otp: string): Promise<void> {
  // eslint-disable-next-line no-console -- required by the assignment: log the submitted code
  console.log(`[mockOtpApi] Verifying OTP: ${otp}`);

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (otp === VALID_OTP) {
        resolve();
      } else {
        reject(new Error('The code you entered is incorrect. Please try again.'));
      }
    }, VERIFY_DELAY_MS);
  });
}

/** "Resends" an OTP to the user's masked target (phone/email). */
export function resendOtp(): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, RESEND_DELAY_MS);
  });
}
