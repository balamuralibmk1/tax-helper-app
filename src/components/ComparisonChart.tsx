import React from 'react';
import { View, StyleSheet, Text, Dimensions } from 'react-native';
import Svg, { Rect, G, Line, Defs, LinearGradient, Stop } from 'react-native-svg';

interface ComparisonChartProps {
  oldTax: number;
  newTax: number;
}

export const ComparisonChart: React.FC<ComparisonChartProps> = ({ oldTax, newTax }) => {
  const screenWidth = Dimensions.get('window').width - 64; // Adjust for card padding
  const chartHeight = 160;
  
  const maxTax = Math.max(oldTax, newTax, 10000); // Avoid division by zero
  const oldHeight = (oldTax / maxTax) * 110;
  const newHeight = (newTax / maxTax) * 110;

  const formatCurrency = (val: number) => {
    return '₹' + val.toLocaleString('en-IN');
  };

  const oldTaxRounded = Math.round(oldTax);
  const newTaxRounded = Math.round(newTax);
  const savings = oldTaxRounded > newTaxRounded ? oldTaxRounded - newTaxRounded : 0;

  return (
    <View style={styles.container}>
      <Svg width={screenWidth} height={chartHeight}>
        <Defs>
          <LinearGradient id="oldGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#f43f5e" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#be123c" stopOpacity="0.3" />
          </LinearGradient>
          <LinearGradient id="newGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#047857" stopOpacity="0.3" />
          </LinearGradient>
        </Defs>

        {/* Grid lines */}
        <Line x1="40" y1="20" x2={screenWidth - 20} y2="20" stroke="#334155" strokeWidth="0.5" strokeDasharray="4" />
        <Line x1="40" y1="75" x2={screenWidth - 20} y2="75" stroke="#334155" strokeWidth="0.5" strokeDasharray="4" />
        <Line x1="40" y1="130" x2={screenWidth - 20} y2="130" stroke="#334155" strokeWidth="1" />

        {/* Old Regime Bar */}
        <G>
          <Rect
            x={(screenWidth - 60) / 4}
            y={130 - oldHeight}
            width="45"
            height={oldHeight}
            rx="6"
            fill="url(#oldGrad)"
          />
        </G>

        {/* New Regime Bar */}
        <G>
          <Rect
            x={((screenWidth - 60) / 4) * 3}
            y={130 - newHeight}
            width="45"
            height={newHeight}
            rx="6"
            fill="url(#newGrad)"
          />
        </G>
      </Svg>

      <View style={styles.labelsContainer}>
        <View style={styles.barLabelGroup}>
          <Text style={[styles.barValue, { color: '#f43f5e' }]}>{formatCurrency(oldTaxRounded)}</Text>
          <Text style={styles.barLabel}>Old Regime</Text>
        </View>
        <View style={styles.barLabelGroup}>
          <Text style={[styles.barValue, { color: '#10b981' }]}>{formatCurrency(newTaxRounded)}</Text>
          <Text style={styles.barLabel}>New Regime</Text>
        </View>
      </View>

      {savings > 0 && (
        <View style={styles.savingsContainer}>
          <Text style={styles.savingsText}>
            You save <Text style={styles.savingsHighlight}>{formatCurrency(savings)}</Text> under the New Regime!
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 12,
  },
  labelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 8,
  },
  barLabelGroup: {
    alignItems: 'center',
  },
  barValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  barLabel: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  savingsContainer: {
    marginTop: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  savingsText: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '500',
  },
  savingsHighlight: {
    color: '#10b981',
    fontWeight: 'bold',
  },
});
