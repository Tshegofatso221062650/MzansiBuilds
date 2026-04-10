import React from 'react';
import { Image, ImageStyle, StyleProp, View, ViewStyle } from 'react-native';

interface LogoProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  showText?: boolean;
}

export function Logo({ size = 80, style, imageStyle, showText = false }: LogoProps) {
  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      <Image
        source={require('../assets/images/Modern tech logo with African circuit design.png')}
        style={[
          {
            width: size,
            height: size,
            resizeMode: 'contain',
            borderRadius: size / 2,
            overflow: 'hidden',
          },
          imageStyle,
        ]}
      />
      {showText && (
        <View style={{ marginTop: 8 }}>
          {/* Text can be added if needed */}
        </View>
      )}
    </View>
  );
}
