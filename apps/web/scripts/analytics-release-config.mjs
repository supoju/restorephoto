// Only an explicit production build enables owner tags; NODE_ENV is not a release flag.
export const buildEnv = process.env.NEXT_PUBLIC_BUILD_ENV ?? '';
