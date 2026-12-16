/**
 * Routes: Quản lý danh sách hộ sản xuất VietGAP
 */

const express = require('express');
const router = express.Router();
const {
  getHouseholds,
  getHouseholdsForDropdown,
  createHousehold,
  updateHousehold,
  deleteHousehold,
  getHouseholdById,
  importHouseholds
} = require('../controllers/vietGAPHouseholdController');
const { protect } = require('../middlewares/authMiddleware');
const { canManageHtxMembers } = require('../utils/roles');
const requireHouseholdManager = (req, res, next) => canManageHtxMembers(req.user.role)
  ? next()
  : res.status(403).json({ success: false, message: 'Bạn không có quyền quản lý hộ sản xuất.' });

// Public routes - none

// Protected routes
router.use(protect);

router.route('/')
  .get(getHouseholds)
  .post(requireHouseholdManager, createHousehold);

router.get('/dropdown', getHouseholdsForDropdown);
router.post('/import', requireHouseholdManager, importHouseholds);

router.route('/:id')
  .get(getHouseholdById)
  .put(requireHouseholdManager, updateHousehold)
  .delete(requireHouseholdManager, deleteHousehold);

module.exports = router;
