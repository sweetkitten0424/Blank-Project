// Automatically include Next.js types
/// <reference types="next" />
/// <reference types="next/types/global" />

// Path aliases
declare module '@components/*' {
  import { ComponentType } from 'react';
  const Component: ComponentType<any>;
  export default Component;
}
declare module '@utils/*' {
  import api from './utils/api';
  export default api;
}

// Image and asset imports
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.png';
declare module '*.svg';