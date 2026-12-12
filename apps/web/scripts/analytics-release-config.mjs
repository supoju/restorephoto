// Analytics is opt-in for release builds; unset or any other value is off.
export const buildEnvironment = process.env.NEXT_PUBLIC_BUILD_ENV ?? '';
// Retain the existing GA4 enhanced-measurement approval guard (not an ID source).
export const enhancedMeasurementDisabled = process.env.GA4_ENHANCED_MEASUREMENT_DISABLED ?? 'true';
