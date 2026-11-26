export const DEMO_DATA_ENABLED =
  import.meta.env.MODE === 'test' ||
  import.meta.env.VITE_DEMO_DATA_ENABLED === 'true' ||
  import.meta.env.VITE_DEMO_MODE === 'true';

export const assertDemoDataEnabled = (error) => {
  if (!DEMO_DATA_ENABLED) throw error;
};