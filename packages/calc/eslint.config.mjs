import { createNodeConfig } from '@focus-sash/eslint-config/node';

export default [...createNodeConfig(import.meta.dirname), { ignores: ['src/engine/**'] }];
