const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const DailyJournalEntry = require('../models/DailyJournalEntry');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res) => {
  try {
    const entries = await DailyJournalEntry.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(1000).lean();
    res.json({ success: true, data: entries });
  } catch (_error) { res.status(500).json({ success: false, message: 'Không tải được nhật ký hằng ngày.' }); }
});

router.post('/', async (req, res) => {
  try {
    const { actKey, content, sub, note, phi } = req.body;
    const entry = await DailyJournalEntry.create({ userId: req.user._id, actKey, content, sub, note, phi: phi ?? undefined, parcelCode: req.user.plantingRegionCode || '' });
    res.status(201).json({ success: true, data: entry });
  } catch (error) {
    res.status(error.name === 'ValidationError' ? 400 : 500).json({ success: false, message: error.name === 'ValidationError' ? 'Nội dung nhật ký không hợp lệ.' : 'Không lưu được nhật ký hằng ngày.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const entry = await DailyJournalEntry.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ success: false, message: 'Không tìm thấy nhật ký.' });
    res.json({ success: true });
  } catch (error) { res.status(error.name === 'CastError' ? 400 : 500).json({ success: false, message: 'Không xóa được nhật ký.' }); }
});

module.exports = router;
