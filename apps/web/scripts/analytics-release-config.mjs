// The release must opt in explicitly; the generic web build also serves staging.
export const buildEnv = process.env.NEXT_PUBLIC_BUILD_ENV ?? '';
// Owner confirmed GA4 enhanced measurement is off.
export const enhancedMeasurementDisabled = process.env.GA4_ENHANCED_MEASUREMENT_DISABLED ?? 'true';
