import { createPortalViteConfig } from '../../vite.portal.config.js';

export default createPortalViteConfig({
  portalDir: 'apps/staff',
  port: 5175,
  outDir: 'dist/staff',
});
