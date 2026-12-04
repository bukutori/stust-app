import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';

export const PIXEL_FONT_FAMILY = 'DotGothic16_400Regular';

interface PixelTextProps extends TextProps {
  children: React.ReactNode;
}

export default function PixelText({ style, children, ...rest }: PixelTextProps) {
  return (
    <Text style={[styles.pixelBase, style]} {...rest}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  pixelBase: {
    fontFamily: PIXEL_FONT_FAMILY,
    letterSpacing: 0.6,
  },
});