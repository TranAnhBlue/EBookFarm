const PlantingRegion = require('../models/PlantingRegion');
const User = require('../models/User');
const HtxManagementRecord = require('../models/HtxManagementRecord');
const FarmJournal = require('../models/FarmJournal');
const ProductionBatch = require('../models/ProductionBatch');
const HtxJournal = require('../models/HtxJournal');
const DailyJournalEntry = require('../models/DailyJournalEntry');
const { createLog } = require('./logController');
const { ROLES, normalizeRole, isAdminRole, isHtxRole, getHtxOwnerId } = require('../utils/roles');
const { validatePreHarvestInterval } = require('../utils/journalCompliance');
const { readBoundary, overlapsBoundary } = require('../utils/plantingRegionGeometry');
const { getCurrentWeather } = require('../services/plantingRegionWeather');
const { randomUUID } = require('crypto');
const { validateRegionPolicy } = require('../utils/plantingRegionPolicy');

const canChangeRegionStatus = role => isAdminRole(role) || normalizeRole(role) === ROLES.HTX_DIRECTOR;

async function regionUsage(region) {
  const linkedUsers = await User.find({ $or: [{ plantingRegionId: region._id }, { _id: { $in: region.farmerIds || [] } }] }).select('_id');
  const ids = linkedUsers.map(user => user._id);
  const htxUsers = await User.find({ $or: [{ htxId: region.htxId }, { _id: region.htxId }] }).select('_id');
  const [journal, activeJournal, assignment, daily] = await Promise.all([
    FarmJournal.exists({ userId: { $in: ids } }),
    FarmJournal.exists({ userId: { $in: ids }, status: { $in: ['Draft', 'Submitted'] } }),
    HtxJournal.exists({ htxId: region.htxId, status: 'Active', 'farmers.farmerId': { $in: ids } }),
    region.code ? DailyJournalEntry.exists({ parcelCode: region.code, userId: { $in: htxUsers.map(user => user._id) } }) : null,
  ]);
  return { hasFarmers: ids.length > 0 || (region.farmerIds || []).length > 0, hasJournal: Boolean(journal || daily), hasActiveJournal: Boolean(activeJournal || assignment) };
}

const canManageRegions = (role) => {
  const normalized = normalizeRole(role);
  return isAdminRole(role) || [ROLES.HTX_DIRECTOR, ROLES.HTX_TECHNICAL, ROLES.HTX_SUPERVISOR].includes(normalized);
};

const getScopedRegionFilter = (req) => (
  isAdminRole(req.user.role) ? {} : { htxId: getHtxOwnerId(req.user) }
);

const normalizeAttachments = (attachments = [], userId) => {
  if (!Array.isArray(attachments)) return [];
  return attachments.filter(item => item?.url).slice(0, 20).map(item => ({
    url: String(item.url),
    name: item.name ? String(item.name) : '',
    type: item.type === 'image' ? 'image' : 'document',
    mimeType: item.mimeType ? String(item.mimeType) : '',
    size: Number(item.size) || 0,
    uploadedBy: item.uploadedBy || userId,
    uploadedAt: item.uploadedAt || new Date(),
  }));
};

const validateFarmers = async (req, farmerIds = []) => {
  const ids = [...new Set((Array.isArray(farmerIds) ? farmerIds : []).filter(Boolean).map(String))];
  if (!ids.length) return [];
  const htxId = getHtxOwnerId(req.user);
  const farmers = await User.find({
    _id: { $in: ids },
    role: { $in: ['FARMER', 'Farmer', 'User'] },
    ...(isAdminRole(req.user.role) ? {} : { htxId }),
  }).select('_id');
  return farmers.map(farmer => farmer._id);
};

const listPlantingRegions = async (req, res) => {
  try {
    let filter = {};
    if (isAdminRole(req.user.role)) {
      filter = {};
    } else if (isHtxRole(req.user.role)) {
      filter = { htxId: getHtxOwnerId(req.user) };
    } else {
      const userHtxId = req.user.htxId;
      const conditions = [
        { farmerIds: req.user._id },
        { createdBy: req.user._id },
      ];
      if (userHtxId) {
        conditions.push({ htxId: userHtxId });
      }
      filter = { $or: conditions };
    }

    const regions = await PlantingRegion.find(filter)
      .populate('farmerIds', 'fullname username farmCode farmArea phone address province ward')
      .populate('createdBy', 'fullname username')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: regions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPlantingRegion = async (req, res) => {
  try {
    if (!canManageRegions(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem hồ sơ vùng trồng.' });
    }

    const region = await PlantingRegion.findOne({ ...getScopedRegionFilter(req), _id: req.params.id })
      .populate('farmerIds', 'fullname username farmCode farmArea phone address province ward')
      .populate('createdBy', 'fullname username');

    if (!region) return res.status(404).json({ success: false, message: 'Không tìm thấy vùng trồng.' });
    res.json({ success: true, data: region });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getRegionWeather = async (req, res) => {
  try {
    if (!canManageRegions(req.user.role)) return res.status(403).json({ success: false, message: 'Bạn không có quyền xem thời tiết vùng trồng.' });
    const region = await PlantingRegion.findOne({ ...getScopedRegionFilter(req), _id: req.params.id }).select('center');
    if (!region) return res.status(404).json({ success: false, message: 'Không tìm thấy vùng trồng.' });
    const data = await getCurrentWeather(region.center);
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(error.status || 502).json({ success: false, message: error.status ? error.message : 'Không tải được thời tiết từ Open-Meteo.' });
  }
};

const savePlantingRegion = async (req, res) => {
  try {
    if (!canManageRegions(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật hồ sơ vùng trồng.' });
    }

    const scope = req.params.id ? { ...getScopedRegionFilter(req), _id: req.params.id } : null;
    const existing = scope ? await PlantingRegion.findOne(scope) : null;
    if (scope && !existing) return res.status(404).json({ success: false, message: 'Không tìm thấy vùng trồng.' });

    const htxId = existing?.htxId || getHtxOwnerId(req.user);
    const fields = ['code', 'name', 'cropName', 'standard', 'province', 'ward', 'address', 'description', 'areaM2', 'allowedPesticides', 'inspectionProfile', 'status'];
    const payload = { updatedBy: req.user._id };
    for (const field of fields) {
      if (Object.hasOwn(req.body, field)) payload[field] = req.body[field];
    }
    if (!existing && !payload.code) payload.code = `VT-${randomUUID()}`;
    if (Object.hasOwn(req.body, 'attachments')) payload.attachments = normalizeAttachments(req.body.attachments, req.user._id);
    if (Object.hasOwn(req.body, 'farmerIds')) {
      if (!Array.isArray(req.body.farmerIds)) return res.status(400).json({ success: false, message: 'Danh sách hộ không hợp lệ.' });
      const requested = [...new Set(req.body.farmerIds.map(String))];
      payload.farmerIds = await validateFarmers(req, requested);
      if (payload.farmerIds.length !== requested.length) return res.status(400).json({ success: false, message: 'Có hộ không thuộc HTX hoặc không tồn tại.' });
      const assigned = await User.findOne({ _id: { $in: payload.farmerIds }, plantingRegionId: { $exists: true, $ne: null, ...(existing ? { $nin: [existing._id] } : {}) } }).select('fullname username');
      if (assigned) return res.status(409).json({ success: false, message: `Hộ ${assigned.fullname || assigned.username} đã được gán vùng trồng khác.` });
    }

    let boundaryChanged = false;
    if (Object.hasOwn(req.body, 'boundary')) {
      const geometry = readBoundary(req.body.boundary);
      if (!geometry) return res.status(400).json({ success: false, message: 'Ranh giới phải có ít nhất ba đỉnh hợp lệ và không được tự cắt.' });

      if (geometry.shape) {
        boundaryChanged = geometry.boundary.length !== existing?.boundary?.length || geometry.boundary.some((point, index) => (
          point.lat !== existing.boundary[index].lat || point.lng !== existing.boundary[index].lng
        ));
        if (boundaryChanged) {
          const candidates = await PlantingRegion.find({ ...(existing ? { _id: { $ne: existing._id } } : {}), 'boundary.2': { $exists: true } })
            .select('code htxId boundary').lean();
          const conflict = candidates.find(region => overlapsBoundary(geometry.shape, region.boundary));
          if (conflict) return res.status(409).json({ success: false, message: String(conflict.htxId) === String(htxId) ? `Ranh giới chồng lấn với vùng ${conflict.code}.` : 'Ranh giới chồng lấn với vùng trồng đã có.' });
        }
        payload.areaM2 = geometry.areaM2;
        payload.center = geometry.center;
      } else {
        boundaryChanged = Boolean(existing?.boundary?.length);
        if (!Object.hasOwn(payload, 'areaM2')) payload.areaM2 = 0;
        payload.center = null;
      }
      payload.boundary = geometry.boundary;
    }

    if (!Object.hasOwn(req.body, 'boundary') && existing?.boundary?.length >= 3) {
      const existingGeometry = readBoundary(existing.boundary.map(point => ({ lat: point.lat, lng: point.lng })));
      if (!existingGeometry?.shape) return res.status(400).json({ success: false, message: 'Ranh giới hiện tại không hợp lệ. Hãy chỉnh sửa lại trước khi lưu.' });
      payload.areaM2 = existingGeometry.areaM2;
      payload.center = existingGeometry.center;
    } else if (!payload.center && Object.hasOwn(req.body, 'center') && !payload.boundary?.length) payload.center = req.body.center;
    if (Object.hasOwn(payload, 'areaM2') && (typeof payload.areaM2 !== 'number' || !Number.isFinite(payload.areaM2) || payload.areaM2 < 0)) {
      return res.status(400).json({ success: false, message: 'Diện tích phải là số không âm.' });
    }
    if (payload.center != null && (!Number.isFinite(payload.center?.lat) || !Number.isFinite(payload.center?.lng)
        || Math.abs(payload.center.lat) > 90 || Math.abs(payload.center.lng) > 180)) {
      return res.status(400).json({ success: false, message: 'Tọa độ tâm vùng trồng không hợp lệ.' });
    }

    const effective = { code: payload.code ?? existing?.code, name: payload.name ?? existing?.name, address: payload.address ?? existing?.address, areaM2: payload.areaM2 ?? existing?.areaM2, boundary: payload.boundary ?? existing?.boundary ?? [], status: payload.status ?? existing?.status ?? 'Draft' };
    const policyError = validateRegionPolicy(existing, effective, canChangeRegionStatus(req.user.role));
    if (policyError) return res.status(400).json({ success: false, message: policyError });
    if (existing && (boundaryChanged || effective.status !== existing.status || (payload.code && payload.code !== existing.code) || payload.farmerIds)) {
      const usage = await regionUsage(existing);
      if (usage.hasActiveJournal && (boundaryChanged || ['Suspended', 'Archived'].includes(effective.status) && effective.status !== existing.status)) {
        return res.status(409).json({ success: false, message: 'Vùng đang gắn với nhật ký hoặc phân công canh tác còn hoạt động; không thể đổi ranh giới, tạm dừng hoặc lưu trữ.' });
      }
      if (payload.code && payload.code !== existing.code && (usage.hasFarmers || usage.hasJournal)) return res.status(409).json({ success: false, message: 'Không thể đổi mã vùng đã gắn hộ hoặc nhật ký.' });
      if (payload.farmerIds && usage.hasJournal && (existing.farmerIds || []).some(id => !payload.farmerIds.some(next => String(next) === String(id)))) return res.status(409).json({ success: false, message: 'Không thể gỡ hộ khỏi vùng đã có nhật ký liên quan.' });
    }

    const region = scope
      ? await PlantingRegion.findOneAndUpdate(scope, { $set: payload }, { new: true, runValidators: true })
      : await PlantingRegion.create({ ...payload, htxId, createdBy: req.user._id });
    if (!region) return res.status(404).json({ success: false, message: 'Không tìm thấy vùng trồng.' });

    if (payload.farmerIds && existing) {
      await User.updateMany(
        { _id: { $in: existing.farmerIds, $nin: region.farmerIds }, plantingRegionId: region._id },
        { $unset: { plantingRegionId: '', plantingRegionCode: '', farmCoordinates: '' } }
      );
    }
    await User.updateMany(
      { _id: { $in: region.farmerIds }, ...(payload.farmerIds ? {} : { $or: [{ plantingRegionId: region._id }, { plantingRegionId: null }] }) },
      { $set: { plantingRegionId: region._id, plantingRegionCode: region.code, farmCoordinates: region.center } }
    );

    await createLog(req.user._id, req.params.id ? 'Cập nhật vùng trồng' : 'Tạo vùng trồng', region._id, 'PlantingRegion', {
      code: region.code,
      name: region.name,
    }).catch(error => console.error('Không ghi được lịch sử vùng trồng:', error.message));

    res.status(req.params.id ? 200 : 201).json({ success: true, data: region });
  } catch (error) {
    const status = error.code === 11000 ? 409 : ['ValidationError', 'CastError'].includes(error.name) ? 400 : 500;
    res.status(status).json({ success: false, message: error.code === 11000 ? 'Mã vùng trồng đã tồn tại trong HTX.' : error.message });
  }
};

const deletePlantingRegion = async (req, res) => {
  try {
    if (!canManageRegions(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa hồ sơ vùng trồng.' });
    }

    const scope = { ...getScopedRegionFilter(req), _id: req.params.id };
    const region = await PlantingRegion.findOne(scope);
    if (!region) return res.status(404).json({ success: false, message: 'Không tìm thấy vùng trồng.' });

    const usage = await regionUsage(region);
    if (usage.hasFarmers || usage.hasJournal || usage.hasActiveJournal) return res.status(409).json({ success: false, message: 'Không thể xóa vùng đã gắn hộ hoặc nhật ký. Hãy lưu trữ để giữ hồ sơ.' });
    await PlantingRegion.findOneAndDelete(scope);

    await User.updateMany(
      { plantingRegionId: region._id },
      { $unset: { plantingRegionId: '', plantingRegionCode: '', farmCoordinates: '' } }
    );

    await createLog(req.user._id, 'Xóa vùng trồng', region._id, 'PlantingRegion', { code: region.code })
      .catch(error => console.error('Không ghi được lịch sử xóa vùng trồng:', error.message));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getInspectionDossier = async (req, res) => {
  try {
    if (!canManageRegions(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem hồ sơ thanh tra.' });
    }

    const region = await PlantingRegion.findOne({ ...getScopedRegionFilter(req), _id: req.params.id })
      .populate('farmerIds', 'fullname username farmCode farmArea phone address province ward');
    if (!region) return res.status(404).json({ success: false, message: 'Không tìm thấy vùng trồng.' });

    const farmerIds = region.farmerIds.map(farmer => farmer._id);
    const [journals, trainings, audits, harvestDocs, salesDocs] = await Promise.all([
      FarmJournal.find({ userId: { $in: farmerIds } }).populate('schemaId', 'name category').populate('userId', 'fullname username farmCode'),
      HtxManagementRecord.find({ htxId: region.htxId, module: { $in: ['training', 'technical-training'] }, farmerIds: { $in: farmerIds } }),
      HtxManagementRecord.find({ htxId: region.htxId, module: { $in: ['material-supervision', 'product-inspections', 'nonconformities', 'technical-reports'] }, farmerIds: { $in: farmerIds } }),
      HtxManagementRecord.find({ htxId: region.htxId, module: { $in: ['product-finalization'] }, farmerIds: { $in: farmerIds } }),
      HtxManagementRecord.find({ htxId: region.htxId, module: { $in: ['distribution-orders', 'distribution-finance-requests', 'accounting-transactions'] }, farmerIds: { $in: farmerIds } }),
    ]);

    const journalCompliance = journals.map(journal => ({
      journalId: journal._id,
      farmer: journal.userId,
      schema: journal.schemaId,
      status: journal.status,
      progress: journal.progress,
      compliance: validatePreHarvestInterval(journal.entries),
    }));

    const relatedBatchIds = journals.map(journal => journal.batchId).filter(Boolean);
    const linkedBatches = await ProductionBatch.find({ _id: { $in: relatedBatchIds } }).populate('productId', 'name gtin category');

    const checks = [
      { key: 'farmers', label: 'Danh sách hộ tham gia vùng trồng', ok: region.farmerIds.length > 0, evidence: `${region.farmerIds.length} hộ` },
      { key: 'map', label: 'Bản đồ/tọa độ vùng trồng', ok: !!region.center?.lat && !!region.center?.lng && region.boundary.length >= 3, evidence: region.boundary.length ? `${region.boundary.length} điểm ranh giới` : 'Chưa có ranh giới' },
      { key: 'journals', label: 'Nhật ký canh tác từng hộ', ok: farmerIds.length > 0 && farmerIds.every(id => journals.some(journal => String(journal.userId?._id) === String(id))), evidence: `${journals.length} sổ` },
      { key: 'pesticidePhi', label: 'Kiểm soát thuốc BVTV và thời gian cách ly', ok: journalCompliance.length > 0 && journalCompliance.every(item => item.compliance.ok), evidence: journalCompliance.length ? `${journalCompliance.filter(item => !item.compliance.ok).length} sổ cần xử lý` : 'Chưa có nhật ký để kiểm tra' },
      { key: 'training', label: 'Hồ sơ tập huấn nông dân', ok: trainings.length > 0 || region.inspectionProfile?.trainingReady, evidence: `${trainings.length} hồ sơ` },
      { key: 'audit', label: 'Hồ sơ giám sát nội bộ', ok: audits.length > 0 || region.inspectionProfile?.internalAuditReady, evidence: `${audits.length} hồ sơ` },
      { key: 'harvest', label: 'Hồ sơ thu hoạch/hoàn thiện sản phẩm', ok: harvestDocs.length > 0, evidence: `${harvestDocs.length} hồ sơ` },
      { key: 'sales', label: 'Hồ sơ bán hàng/đối soát', ok: salesDocs.length > 0, evidence: `${salesDocs.length} hồ sơ` },
      { key: 'trace', label: 'Truy xuất từ thành phẩm về lô sản xuất', ok: linkedBatches.length > 0, evidence: `${linkedBatches.length} lô truy xuất` },
    ];

    res.json({
      success: true,
      data: {
        region,
        checks,
        journals: journalCompliance,
        trainings,
        audits,
        harvestDocs,
        salesDocs,
        batches: linkedBatches,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  listPlantingRegions,
  getPlantingRegion,
  getRegionWeather,
  savePlantingRegion,
  deletePlantingRegion,
  getInspectionDossier,
};
