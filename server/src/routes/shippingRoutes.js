import { Router } from 'express';
import { requireAuth, requireStaffPermission } from '../middleware/auth.js';

const router = Router();

// Phase 5 stubs — courier integration awaits confirmed Shiprocket/Delhivery/India Post setup.
router.get('/rates', requireAuth, (_req, res) => {
  res.status(501).json({
    error: 'Courier rate lookup (Shiprocket / Delhivery / India Post) is pending Phase 5 configuration.',
  });
});

router.post('/shipments', requireAuth, requireStaffPermission('update_shipping'), (_req, res) => {
  res.status(501).json({
    error: 'Courier shipment dispatch is pending Phase 5 configuration.',
  });
});

export default router;
