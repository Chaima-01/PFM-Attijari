import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from './Icon';
import { CATEGORY_CONFIG } from '../constants/categories';

import { themed, couleurSombre } from '../constants/theme';
import { getMode } from '../settings';
export default function CategoryIcon({ category, size = 20 }) {
  const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG['Autres'];
  return (
    <View style={[styles.circle, { backgroundColor: getMode() === 'sombre' ? couleurSombre('backgroundColor', config.bg) : config.bg, width: size * 2.2, height: size * 2.2, borderRadius: size * 1.1 }]}>
      <Ionicons name={config.icon} size={size} color={config.color} />
    </View>
  );
}

const styles = themed(StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
}));