const express = require('express');
const {
  listPlantingRegions,
  getPlantingRegion,
  getRegionWeather,
  savePlantingRegion,
  deletePlantingRegion,
  getInspectionDossier,
} = require('../controllers/plantingRegionController');
const { protect, htxOrAdmin } = require('../middlewares/authMiddleware');
const PlantingRegion = require('../models/PlantingRegion');

const router = express.Router();

// ── Farmer-accessible: GET own parcel only ──────────────────────────────────
router.get('/my-parcel', protect, async (req, res) => {
  try {
    const { _id, htxId, plantingRegionId, plantingRegionCode } = req.user;
    if (!plantingRegionId && !plantingRegionCode) {
      return res.json({ success: true, data: null, message: 'Tài khoản chưa được gán vùng trồng.' });
    }

    const association = plantingRegionId ? { _id: plantingRegionId } : { code: plantingRegionCode };
    const scope = htxId ? { htxId } : { $or: [{ farmerIds: _id }, { createdBy: _id }] };
    const region = await PlantingRegion.findOne({ ...association, ...scope }).lean();
    return res.json({ success: true, data: region || null });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── Authenticated users (Farmer, HTX, Admin) ────────────────────────────────
router.get('/', protect, listPlantingRegions);

// ── HTX / Admin only for management ─────────────────────────────────────────
router.post('/', protect, htxOrAdmin, savePlantingRegion);
router.get('/:id/weather', protect, htxOrAdmin, getRegionWeather);
router.get('/:id/dossier', protect, htxOrAdmin, getInspectionDossier);

router.route('/:id')
  .get(protect, getPlantingRegion)
  .put(protect, htxOrAdmin, savePlantingRegion)
  .delete(protect, htxOrAdmin, deletePlantingRegion);

module.exports = router;
