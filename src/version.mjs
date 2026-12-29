import { createRequire } from 'node:module';

export const SERVER_VERSION = createRequire(import.meta.url)('../package.json').version;
