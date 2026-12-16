const transitions = {
  Draft: ['Draft', 'Active', 'Archived'],
  Active: ['Active', 'Suspended', 'Archived'],
  Suspended: ['Suspended', 'Active', 'Archived'],
  Archived: ['Archived', 'Draft'],
};

function validateRegionPolicy(existing, values, canChangeStatus) {
  const previous = existing?.status || 'Draft';
  const next = values.status || previous;
  if (!transitions[previous]?.includes(next)) return 'Không thể chuyển sang trạng thái này. Hãy khôi phục vùng lưu trữ về bản nháp trước.';
  if (next !== previous && !canChangeStatus) return 'Chỉ giám đốc HTX hoặc quản trị viên được thay đổi trạng thái vùng trồng.';
  if (!existing && next !== 'Draft') return 'Vùng trồng mới phải được tạo ở trạng thái bản nháp.';
  if (existing && previous === 'Archived' && next === 'Archived') return 'Vùng đã lưu trữ chỉ được xem. Hãy khôi phục về bản nháp trước khi chỉnh sửa.';
  if (typeof values.name !== 'string' || !values.name.trim()) return 'Tên vùng trồng không được để trống.';
  if (typeof values.code !== 'string' || !values.code.trim()) return 'Mã vùng trồng không được để trống.';
  if (next === 'Active') {
    if (typeof values.address !== 'string' || !values.address.trim()) return 'Cần nhập địa chỉ trước khi đưa vùng vào hoạt động.';
    if (!Number.isFinite(values.areaM2) || values.areaM2 <= 0) return 'Diện tích phải lớn hơn 0 trước khi đưa vùng vào hoạt động.';
    if (!Array.isArray(values.boundary) || values.boundary.length < 3) return 'Cần vẽ ranh giới hợp lệ trước khi đưa vùng vào hoạt động.';
  }
  return null;
}

module.exports = { transitions, validateRegionPolicy };
