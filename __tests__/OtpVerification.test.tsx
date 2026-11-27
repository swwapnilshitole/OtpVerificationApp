/**
 * @format
 */
import React from 'react';
import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { OtpVerificationScreen } from '../src/components/OtpVerification/OtpVerificationScreen';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

/**
 * Types digits into the OTP boxes starting at `startIndex`, mirroring real
 * user input where each keystroke lands in the next box.
 */
async function typeOtp(digits: string, startIndex = 0) {
  for (const [offset, digit] of digits.split('').entries()) {
    // eslint-disable-next-line no-await-in-loop -- digits must be typed sequentially, like a real user
    await fireEvent.changeText(screen.getByTestId(`otp-digit-${startIndex + offset}`), digit);
  }
}

describe('OtpVerificationScreen', () => {
  it('renders 4 OTP input boxes by default', async () => {
    await render(<OtpVerificationScreen purpose="login" maskedTarget="+1 555-0100" />);

    expect(screen.getByTestId('otp-digit-0')).toBeTruthy();
    expect(screen.getByTestId('otp-digit-1')).toBeTruthy();
    expect(screen.getByTestId('otp-digit-2')).toBeTruthy();
    expect(screen.getByTestId('otp-digit-3')).toBeTruthy();
  });

  it('keeps the Verify button disabled until all 4 digits are entered', async () => {
    await render(<OtpVerificationScreen purpose="login" maskedTarget="+1 555-0100" />);

    // Re-query after each change: the button is a new element on every
    // render, so a reference captured before typing would report stale props.
    expect(screen.getByLabelText('Verify & Sign In').props.accessibilityState?.disabled).toBe(
      true,
    );

    await typeOtp('123');
    expect(screen.getByLabelText('Verify & Sign In').props.accessibilityState?.disabled).toBe(
      true,
    );

    await typeOtp('4', 3); // fills the last remaining box (index 3)
    expect(screen.getByLabelText('Verify & Sign In').props.accessibilityState?.disabled).toBe(
      false,
    );
  });

  it('logs the 4-digit OTP to console and reports success for the valid code', async () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const onVerifySuccess = jest.fn();
    const user = userEvent.setup();

    await render(
      <OtpVerificationScreen
        purpose="login"
        maskedTarget="+1 555-0100"
        onVerifySuccess={onVerifySuccess}
      />,
    );

    await typeOtp('1234');
    // userEvent auto-advances fake timers for its own internal waits
    // (e.g. the 130ms press delay); we still advance the mock API's
    // 1.2s network delay ourselves below.
    await user.press(screen.getByLabelText('Verify & Sign In'));

    await act(async () => {
      jest.advanceTimersByTime(1200);
    });

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('1234'));
    await waitFor(() => expect(onVerifySuccess).toHaveBeenCalledWith('1234'));

    consoleSpy.mockRestore();
  });

  it('disables Resend OTP with a visible countdown, then enables it once 60s elapse', async () => {
    await render(<OtpVerificationScreen purpose="login" maskedTarget="+1 555-0100" />);

    expect(screen.getByText(/Resend OTP in \d{2}:\d{2}/)).toBeTruthy();
    expect(screen.queryByLabelText('Resend OTP')).toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });

    expect(screen.queryByLabelText('Resend OTP')).toBeTruthy();
  });
});
