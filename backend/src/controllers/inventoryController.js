const { InventoryItem, InventoryTransaction } = require('../models/Inventory');
const mongoose = require('mongoose');
const User = require('../models/User');
const { createNotification } = require('./notificationController');
const { isAdminRole, isHtxRole, isFarmerRole, canManageInventory, getHtxOwnerId } = require('../utils/roles');

const positiveQuantity = value => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const getPublicInventory = async (_req, res) => {
  try {
    const items = await InventoryItem.find({}).select('_id name unit category').lean();
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Không tải được danh mục vật tư.' });
  }
};

// Lấy danh sách vật tư của HTX hoặc Nông dân
const getInventory = async (req, res) => {
  try {
    let filter = {};
    if (req.user) {
      // Nếu có user (Admin/Farmer), lọc theo quyền
      filter = isAdminRole(req.user.role) ? {} : { owner: isHtxRole(req.user.role) ? getHtxOwnerId(req.user) : req.user._id };
    }
    // Nếu không có user (yêu cầu từ Trace page), cho phép lấy toàn bộ để map ID -> Tên
    
    const items = await InventoryItem.find(filter).sort({ updatedAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Thêm vật tư mới (Nhập kho)
const addItem = async (req, res) => {
  let session;
  try {
    const { name, category, unit, quantity, minQuantity, note, evidenceImage } = req.body;
    const amount = positiveQuantity(quantity);
    if (!amount) return res.status(400).json({ success: false, message: 'Số lượng phải lớn hơn 0.' });
    if (isHtxRole(req.user.role) && !canManageInventory(req.user.role)) return res.status(403).json({ success: false, message: 'Bạn không có quyền nhập kho HTX.' });
    const owner = isHtxRole(req.user.role) ? getHtxOwnerId(req.user) : req.user._id;
    session = await mongoose.startSession();
    let item;
    await session.withTransaction(async () => {
      item = await InventoryItem.findOne({ name, owner, unit }).session(session);
      if (item) { item.quantity += amount; await item.save({ session }); }
      else {
        [item] = await InventoryItem.create([{ name, category, unit, quantity: amount, minQuantity, owner }], { session });
      }
      await InventoryTransaction.create([{
        itemId: item._id, type: 'Import', quantity: amount, performedBy: owner,
        note: note || 'Nhập kho hệ thống', evidenceImage: evidenceImage || null,
      }], { session });
    });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  } finally {
    await session?.endSession();
  }
};

// HTX cấp phát vật tư cho nông dân
const distributeItem = async (req, res) => {
  let session;
  try {
    const { itemId, farmerId, quantity, note } = req.body;
    const amount = positiveQuantity(quantity);
    if (!amount) return res.status(400).json({ success: false, message: 'Số lượng phải lớn hơn 0.' });
    if (!isHtxRole(req.user.role) || !canManageInventory(req.user.role)) return res.status(403).json({ success: false, message: 'Bạn không có quyền cấp phát vật tư.' });
    const htxId = getHtxOwnerId(req.user);
    const farmer = await User.findOne({ _id: farmerId, htxId });
    if (!farmer || !isFarmerRole(farmer.role)) return res.status(400).json({ success: false, message: 'Hộ nhận không thuộc HTX của bạn.' });
    session = await mongoose.startSession();
    let htxItem;
    let farmerItem;
    await session.withTransaction(async () => {
      htxItem = await InventoryItem.findOneAndUpdate({ _id: itemId, owner: htxId, quantity: { $gte: amount } }, { $inc: { quantity: -amount } }, { new: true, session });
      if (!htxItem) { const error = new Error('Vật tư không tồn tại hoặc số lượng trong kho không đủ.'); error.status = 400; throw error; }
      farmerItem = await InventoryItem.findOne({ name: htxItem.name, owner: farmerId, unit: htxItem.unit }).session(session);
      if (farmerItem) { farmerItem.quantity += amount; await farmerItem.save({ session }); }
      else [farmerItem] = await InventoryItem.create([{ name: htxItem.name, category: htxItem.category, unit: htxItem.unit, quantity: amount, owner: farmerId }], { session });
      await InventoryTransaction.create([{ itemId: htxItem._id, type: 'Distribute', quantity: amount, receiverId: farmerId, performedBy: htxId, note: note || 'Cấp phát từ HTX' }], { session });
    });
    await createNotification({
      recipient: farmerId,
      sender: htxId,
      title: 'Nhận vật tư mới',
      message: `HTX vừa cấp cho bạn ${amount} ${htxItem.unit} ${htxItem.name}. Vui lòng kiểm tra mục Tồn kho.`,
      type: 'Inventory_Distributed',
      relatedId: farmerItem._id,
      relatedModel: 'InventoryItem'
    }).catch(error => console.error('Không gửi được thông báo cấp phát:', error.message));

    res.json({ success: true, message: 'Cấp phát vật tư thành công.' });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  } finally {
    await session?.endSession();
  }
};

// Lấy lịch sử giao dịch
const getTransactions = async (req, res) => {
  try {
    const userId = isHtxRole(req.user.role) ? getHtxOwnerId(req.user) : req.user._id;
    // Tìm các giao dịch mà user này thực hiện hoặc nhận
    const transactions = await InventoryTransaction.find({
      $or: [
        { performedBy: userId },
        { receiverId: userId }
      ]
    })
    .populate('itemId', 'name unit category')
    .populate('receiverId', 'fullname username')
    .populate('performedBy', 'fullname username')
    .sort({ createdAt: -1 })
    .limit(50);

    res.json({ success: true, data: transactions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Nông dân sử dụng vật tư (Trừ kho khi ghi nhật ký)
const consumeItem = async (req, res) => {
  let session;
  try {
    const { itemId, quantity, note, journalId } = req.body;
    const amount = positiveQuantity(quantity);
    if (!amount) return res.status(400).json({ success: false, message: 'Số lượng phải lớn hơn 0.' });
    const userId = req.user._id;
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const item = await InventoryItem.findOneAndUpdate({ _id: itemId, owner: userId, quantity: { $gte: amount } }, { $inc: { quantity: -amount } }, { new: true, session });
      if (!item) { const error = new Error('Vật tư không tồn tại hoặc số lượng trong kho không đủ.'); error.status = 400; throw error; }
      await InventoryTransaction.create([{ itemId: item._id, type: 'Export', quantity: amount, performedBy: userId, note: note || `Sử dụng trong nhật ký: ${journalId || 'N/A'}` }], { session });
    });

    res.json({ success: true, message: 'Đã trừ tồn kho vật tư.' });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  } finally {
    await session?.endSession();
  }
};

module.exports = {
  getInventory,
  getPublicInventory,
  addItem,
  distributeItem,
  getTransactions,
  consumeItem
};
