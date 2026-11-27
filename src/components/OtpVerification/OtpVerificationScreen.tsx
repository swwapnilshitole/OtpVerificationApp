import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOtpTimer } from '../../hooks/useOtpTimer';
import { resendOtp, verifyOtp } from '../../services/mockOtpApi';
import { OTP_FLOW_CONFIG, OtpVerificationScreenProps } from '../../types/otp';
import { OtpInputBoxes } from './OtpInputBoxes';

const RESEND_COOLDOWN_SECONDS = 60;
const MAX_ATTEMPTS = 3;

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function OtpVerificationScreen({
  purpose,
  maskedTarget,
  length = 4,
  resendCooldownSeconds = RESEND_COOLDOWN_SECONDS,
  maxAttempts = MAX_ATTEMPTS,
  onVerifySuccess,
  onResend,
}: OtpVerificationScreenProps) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(''));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(maxAttempts);
  const [isLocked, setIsLocked] = useState(false);

  const timer = useOtpTimer(resendCooldownSeconds);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const flowConfig = OTP_FLOW_CONFIG[purpose];
  const subtitle = flowConfig.subtitle.replace('{target}', maskedTarget);
  const code = digits.join('');
  const isComplete = code.length === length && digits.every(d => d !== '');

  const playShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const resetInputs = () => {
    setDigits(Array(length).fill(''));
  };

  const handleVerify = async () => {
    if (!isComplete || isVerifying || isLocked) {
      return;
    }

    setError(null);
    setIsVerifying(true);
    try {
      await verifyOtp(code);
      onVerifySuccess?.(code);
    } catch (err) {
      const remaining = attemptsLeft - 1;
      setAttemptsLeft(remaining);
      playShake();
      resetInputs();

      if (remaining <= 0) {
        setIsLocked(true);
        setError(
          'Too many incorrect attempts. Please resend a new code to try again.',
        );
      } else {
        const message = err instanceof Error ? err.message : 'Verification failed.';
        setError(`${message} (${remaining} attempt${remaining === 1 ? '' : 's'} left)`);
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (timer.isActive || isResending) {
      return;
    }

    setIsResending(true);
    try {
      await resendOtp();
      resetInputs();
      setError(null);
      setAttemptsLeft(maxAttempts);
      setIsLocked(false);
      timer.restart();
      onResend?.();
    } finally {
      setIsResending(false);
    }
  };

  return (
    // Only claim the bottom inset here (home indicator / gesture bar). The
    // top inset is handled by whatever screen renders us - in this demo
    // that's App.tsx's header, so claiming 'top' here as well would add the
    // status bar padding twice when nested below it.
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.flex} onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.content}>
            <Text style={styles.title}>{flowConfig.title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>

            <Animated.View
              style={[
                styles.boxesWrapper,
                {
                  transform: [
                    {
                      translateX: shakeAnim.interpolate({
                        inputRange: [-1, 1],
                        outputRange: [-8, 8],
                      }),
                    },
                  ],
                },
              ]}
            >
              <OtpInputBoxes
                length={length}
                value={digits}
                onChange={setDigits}
                disabled={isVerifying || isLocked}
                hasError={!!error}
              />
            </Animated.View>

            {error ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              style={[
                styles.verifyButton,
                (!isComplete || isLocked) && styles.verifyButtonDisabled,
              ]}
              onPress={handleVerify}
              disabled={!isComplete || isVerifying || isLocked}
              accessibilityRole="button"
              accessibilityLabel={flowConfig.verifyButtonLabel}
            >
              {isVerifying ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.verifyButtonText}>
                  {flowConfig.verifyButtonLabel}
                </Text>
              )}
            </Pressable>

            <View style={styles.resendRow}>
              {timer.isActive ? (
                <Text style={styles.resendHint}>
                  Resend OTP in {formatCountdown(timer.secondsLeft)}
                </Text>
              ) : (
                <Pressable
                  onPress={handleResend}
                  disabled={isResending}
                  accessibilityRole="button"
                  accessibilityLabel="Resend OTP"
                >
                  <Text style={styles.resendLink}>
                    {isResending ? 'Resending...' : 'Resend OTP'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#101828',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#475467',
    marginBottom: 32,
    lineHeight: 22,
  },
  boxesWrapper: {
    marginBottom: 20,
  },
  errorBanner: {
    backgroundColor: '#FEF3F2',
    borderColor: '#FECDCA',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    color: '#B42318',
    fontSize: 13,
  },
  verifyButton: {
    backgroundColor: '#2970FF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  verifyButtonDisabled: {
    backgroundColor: '#B8CBFF',
  },
  verifyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resendRow: {
    alignItems: 'center',
  },
  resendHint: {
    color: '#667085',
    fontSize: 14,
  },
  resendLink: {
    color: '#2970FF',
    fontSize: 14,
    fontWeight: '600',
  },
});
