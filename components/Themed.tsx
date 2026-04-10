/**
 * Themed components for the app
 * Uses the unified dark theme from utils/theme/colors
 */
import { Text as DefaultText, View as DefaultView } from 'react-native';

import { Colors } from '@/utils/theme/colors';

type ThemeProps = {
  color?: string;
};

export type TextProps = ThemeProps & DefaultText['props'];
export type ViewProps = ThemeProps & DefaultView['props'];

export function Text(props: TextProps) {
  const { style, color, ...otherProps } = props;
  const textColor = color || Colors.text;

  return <DefaultText style={[{ color: textColor }, style]} {...otherProps} />;
}

export function View(props: ViewProps) {
  const { style, color, ...otherProps } = props;
  const backgroundColor = color || Colors.background;

  return <DefaultView style={[{ backgroundColor }, style]} {...otherProps} />;
}
