import { createPortalViteConfig } from '../../vite.portal.config.js';

export default createPortalViteConfig({
  portalDir: 'apps/admin',
  port: 5174,
  outDir: 'dist/admin',
});
