import en from './en';
import hi from './hi';
import mr from './mr';

export const translations = {
  en,
  hi,
  mr
};

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' }
];

export default translations;
