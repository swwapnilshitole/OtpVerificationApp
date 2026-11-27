import React, { useRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  TextInputInstance,
  TextInputKeyPressEvent,
  View,
} from 'react-native';
import { OtpInputBoxesProps } from '../../types/otp';

const DIGIT_ONLY_REGEX = /[^0-9]/g;

/**
 * Row of single-digit boxes built on plain `TextInput`s (no third-party OTP
 * lib, per the requirements).
 *
 * Each box accepts up to `length` characters rather than just 1. That's what
 * lets us capture two different "many digits at once" cases with the same
 * `onChangeText` handler:
 *  - the user pastes the full code into any box
 *  - iOS/Android SMS autofill drops the whole code into the focused box
 * In both cases we split the digits across the row and move focus to the
 * last box, instead of needing separate paste-detection logic.
 */
export function OtpInputBoxes({
  length,
  value,
  onChange,
  onComplete,
  disabled = false,
  hasError = false,
}: OtpInputBoxesProps) {
  const inputRefs = useRef<Array<TextInputInstance | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const focusBox = (index: number) => {
    inputRefs.current[index]?.focus();
  };

  const emitChange = (next: string[]) => {
    onChange(next);
    if (next.every(digit => digit !== '')) {
      onComplete?.(next.join(''));
    }
  };

  const handleChangeText = (text: string, index: number) => {
    const digits = text.replace(DIGIT_ONLY_REGEX, '');

    if (digits.length > 1) {
      // Paste or SMS autofill: spread the digits across the boxes starting
      // at the current one, then focus the last box we filled.
      const next = [...value];
      let lastFilledIndex = index;
      for (let i = 0; i < digits.length && index + i < length; i += 1) {
        next[index + i] = digits[i];
        lastFilledIndex = index + i;
      }
      emitChange(next);
      focusBox(Math.min(lastFilledIndex, length - 1));
      return;
    }

    const next = [...value];
    next[index] = digits;
    emitChange(next);

    // Auto-advance as soon as a digit is typed.
    if (digits.length === 1 && index < length - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyPress = (event: TextInputKeyPressEvent, index: number) => {
    if (event.nativeEvent.key !== 'Backspace') {
      return;
    }

    // If the current box is already empty, backspace should clear the
    // previous box and move focus there (standard OTP UX) instead of doing
    // nothing.
    if (value[index] === '' && index > 0) {
      const next = [...value];
      next[index - 1] = '';
      onChange(next);
      focusBox(index - 1);
    }
  };

  return (
    <View style={styles.row}>
      {Array.from({ length }).map((_, index) => {
        const digit = value[index] ?? '';
        const isFocused = focusedIndex === index;

        return (
          <TextInput
            key={index}
            ref={ref => {
              inputRefs.current[index] = ref;
            }}
            style={[
              styles.box,
              isFocused && styles.boxFocused,
              hasError && styles.boxError,
              disabled && styles.boxDisabled,
            ]}
            value={digit}
            onChangeText={text => handleChangeText(text, index)}
            onKeyPress={event => handleKeyPress(event, index)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex(current => (current === index ? null : current))}
            keyboardType="number-pad"
            maxLength={length}
            editable={!disabled}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            importantForAutofill="yes"
            selectTextOnFocus
            accessibilityLabel={`OTP digit ${index + 1} of ${length}`}
            testID={`otp-digit-${index}`}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  box: {
    width: 52,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '600',
    color: '#101828',
    backgroundColor: '#FFFFFF',
  },
  boxFocused: {
    borderColor: '#2970FF',
  },
  boxError: {
    borderColor: '#E11D48',
  },
  boxDisabled: {
    backgroundColor: '#F2F4F7',
    color: '#98A2B3',
  },
});
