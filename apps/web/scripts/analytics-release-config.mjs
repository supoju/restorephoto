import { readFile } from 'node:fs/promises';

// Embed only public analytics settings, not the rest of the Shipsite config.
const configUrl = new URL('../../../lib/site-config.json', import.meta.url);
const configText = await readFile(configUrl, 'utf8').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return '{}';
});
const siteConfig = JSON.parse(configText);

export const analyticsDefines = {
  'process.env.NEXT_PUBLIC_BUILD_ENV': JSON.stringify(process.env.NEXT_PUBLIC_BUILD_ENV ?? ''),
  __SHIPSITE_ANALYTICS_TAGS__: JSON.stringify(siteConfig.analyticsTags ?? null),
};
