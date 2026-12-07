import { createPortalViteConfig } from '../../vite.portal.config.js';

export default createPortalViteConfig({
  portalDir: 'apps/main',
  port: 5173,
  outDir: 'dist/main',
});
