import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, StatusBar } from 'react-native';
import { UploadScreen } from './src/screens/UploadScreen';
import { Dashboard } from './src/screens/Dashboard';
import { PaymentScreen } from './src/screens/PaymentScreen';
import { ParsedForm16, ParsedCapitalGains } from './src/utils/parsers';

export default function App() {
  const [screen, setScreen] = useState<'upload' | 'dashboard' | 'payment'>('upload');
  const [data, setData] = useState<{ form16?: ParsedForm16; capGains?: ParsedCapitalGains }>({});
  const [premiumUnlocked, setPremiumUnlocked] = useState(false);

  const handleDataParsed = (parsed: { form16?: ParsedForm16; capGains?: ParsedCapitalGains }) => {
    setData(parsed);
    setScreen('dashboard');
  };

  const handleReset = () => {
    setData({});
    setScreen('upload');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0d0e12" />
      {screen === 'upload' && (
        <UploadScreen onDataParsed={handleDataParsed} />
      )}
      {screen === 'dashboard' && data.form16 && (
        <Dashboard
          form16={data.form16}
          capGains={data.capGains}
          onReset={handleReset}
          onLockPremium={() => setScreen('payment')}
        />
      )}
      {screen === 'payment' && (
        <PaymentScreen
          onBack={() => setScreen('dashboard')}
          onPaymentSuccess={() => {
            setPremiumUnlocked(true);
            setScreen('dashboard');
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d0e12',
  },
});
