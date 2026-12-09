import React from 'react';
import { Image } from 'react-native';

const LOGO = require('../../assets/logo-attijari.png');
const RATIO = 396 / 323; // largeur / hauteur de l'image

// Logo Attijari bank. `taille` = hauteur en pixels.
export default function AttijariLogo({ taille = 28, style }) {
  return (
    <Image
      source={LOGO}
      style={[{ height: taille, width: taille * RATIO }, style]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Attijari bank"
    />
  );
}
