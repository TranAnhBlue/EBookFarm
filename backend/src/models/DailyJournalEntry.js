const mongoose = require('mongoose');

const dailyJournalEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  actKey: { type: String, enum: ['cham_soc', 'bon_phan', 'tuoi_nuoc', 'thuoc_bvtv', 'sau_benh', 'thu_hoach', 'ban_hang', 'danh_gia'], required: true },
  content: { type: String, required: true, trim: true, maxlength: 300 },
  sub: { type: String, trim: true, maxlength: 500 },
  note: { type: String, trim: true, maxlength: 2000 },
  parcelCode: { type: String, trim: true, maxlength: 100 },
  phi: { type: Number, min: 0, max: 365 },
}, { timestamps: true });

dailyJournalEntrySchema.index({ userId: 1, createdAt: -1 });
module.exports = mongoose.model('DailyJournalEntry', dailyJournalEntrySchema);
