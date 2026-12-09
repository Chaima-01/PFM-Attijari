import React from 'react';
import { Ionicons as IoniconsBase } from '@expo/vector-icons';
import { couleurSombre } from '../constants/theme';
import { getMode } from '../settings';

// Ionicons qui adapte sa couleur au mode sombre (une icône noire devient claire).
export function Ionicons({ color, ...props }) {
  const c = getMode() === 'sombre' ? couleurSombre('color', color) : color;
  return <IoniconsBase color={c} {...props} />;
}
Ionicons.glyphMap = IoniconsBase.glyphMap;
