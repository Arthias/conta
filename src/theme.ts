import { useColorScheme } from 'react-native';

const light = {
  bg: '#F6F5F2',
  card: '#FFFFFF',
  text: '#1A1A1A',
  muted: '#6B6B6B',
  border: '#D0CEC8',
  accent: '#1F6F8B',
  error: '#B3261E',
  scrim: 'rgba(0,0,0,0.4)',
};

export type Colors = typeof light;

const dark: Colors = {
  bg: '#121212',
  card: '#1E1E1E',
  text: '#F2F2F2',
  muted: '#A0A0A0',
  border: '#3A3A3A',
  accent: '#6CB8D4',
  error: '#F2B8B5',
  scrim: 'rgba(0,0,0,0.6)',
};

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
