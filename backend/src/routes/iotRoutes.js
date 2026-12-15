const express = require('express');
const router = express.Router();
const { protect, htxOrAdmin } = require('../middlewares/authMiddleware');

// Device ingestion, tenant scoping and alert delivery are not configured yet.
const notConfigured = (_req, res) => res.status(503).json({ success: false, message: 'Chưa cấu hình kết nối cảm biến hoặc gửi cảnh báo IoT.' });
router.get('/telemetry', protect, htxOrAdmin, notConfigured);
router.get('/gis-data', protect, htxOrAdmin, notConfigured);
router.post('/trigger-alert', protect, htxOrAdmin, notConfigured);

module.exports = router;
