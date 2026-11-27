/**
 * Demo host for the reusable OTP Verification screen.
 *
 * A reviewer can switch between Login / Payment / Passcode to see the same
 * `OtpVerificationScreen` component adapt its copy for each FinTech flow.
 *
 * @format
 */

import React, { useState } from 'react';
import { StatusBar, StyleSheet, Text, View, Pressable } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { OtpVerificationScreen } from './src/components/OtpVerification/OtpVerificationScreen';
import { OtpPurpose } from './src/types/otp';

const PURPOSES: { key: OtpPurpose; label: string; maskedTarget: string }[] = [
  { key: 'login', label: 'Login', maskedTarget: '+974 •••• 4821' },
  { key: 'payment', label: 'Payment', maskedTarget: '+974 •••• 4821' },
  { key: 'passcode', label: 'Passcode', maskedTarget: 'j••••@email.com' },
];

function App() {
  const [selectedPurpose, setSelectedPurpose] = useState<OtpPurpose>('login');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selected = PURPOSES.find(p => p.key === selectedPurpose)!;

  const handleVerifySuccess = (otp: string) => {
    setSuccessMessage(`Verified OTP ${otp} for "${selectedPurpose}" flow.`);
  };

  const handleSelectPurpose = (purpose: OtpPurpose) => {
    setSelectedPurpose(purpose);
    setSuccessMessage(null);
  };

  return (
    // SafeAreaProvider must wrap the app once so every SafeAreaView (this
    // one and the one inside OtpVerificationScreen) can read real device
    // insets. RN's built-in SafeAreaView is a no-op on Android, which is why
    // the header used to sit under the status bar/camera cutout.
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.segmentedControl}>
          {PURPOSES.map(({ key, label }) => (
            <Pressable
              key={key}
              style={[styles.segment, selectedPurpose === key && styles.segmentActive]}
              onPress={() => handleSelectPurpose(key)}
              accessibilityRole="button"
              accessibilityLabel={`Show ${label} flow`}
            >
              <Text
                style={[
                  styles.segmentText,
                  selectedPurpose === key && styles.segmentTextActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.helperBanner}>
          <Text style={styles.helperBannerText}>Demo valid OTP: 1234</Text>
        </View>

        {successMessage ? (
          <View style={styles.successBanner}>
            <Text style={styles.successBannerText}>{successMessage}</Text>
          </View>
        ) : null}

        <OtpVerificationScreen
          // Remount per purpose so each flow starts from a clean timer/state.
          key={selectedPurpose}
          purpose={selected.key}
          maskedTarget={selected.maskedTarget}
          onVerifySuccess={handleVerifySuccess}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  segmentedControl: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 12,
    backgroundColor: '#F2F4F7',
    borderRadius: 10,
    padding: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: {
    fontSize: 13,
    color: '#667085',
    fontWeight: '500',
  },
  segmentTextActive: {
    color: '#101828',
    fontWeight: '700',
  },
  helperBanner: {
    marginHorizontal: 24,
    marginTop: 12,
    backgroundColor: '#EFF8FF',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  helperBannerText: {
    color: '#175CD3',
    fontSize: 13,
    fontWeight: '600',
  },
  successBanner: {
    marginHorizontal: 24,
    marginTop: 12,
    backgroundColor: '#ECFDF3',
    borderRadius: 8,
    padding: 10,
  },
  successBannerText: {
    color: '#027A48',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default App;
