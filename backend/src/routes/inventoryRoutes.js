const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const {
  getInventory,
  getPublicInventory,
  addItem,
  distributeItem,
  consumeItem,
  getTransactions
} = require('../controllers/inventoryController');

router.get('/items/public', getPublicInventory); // Public names for tracing, without stock or owner data
router.use(protect);

router.get('/', getInventory);
router.post('/add', addItem);
router.post('/distribute', distributeItem);
router.post('/consume', consumeItem);
router.get('/transactions', getTransactions);

module.exports = router;
