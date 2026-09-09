/**
 * Check if a schema name is considered updated/standardized
 */
export const isSchemaUpdated = (name) => {
  if (!name) return false;
  const normalized = name.toLowerCase().trim();

  // Check specific aquaculture & poultry & livestock
  if (normalized.includes('tôm') || normalized.includes('cá') || normalized.includes('cua')) return true;
  if (normalized.includes('gà đẻ') || normalized.includes('gà thịt') || normalized.includes('bò') || normalized.includes('lợn')) return true;
  if (normalized.includes('trồng trọt') || normalized.includes('nấm')) return true;

  // Crop schemas
  const cropNames = ['cam', 'na', 'dứa', 'chuối', 'xoài', 'vải', 'nhãn', 'sầu riêng', 'hồ tiêu', 'điều', 'chè xanh', 'ổi', 'rau xà lách'];
  if (cropNames.some(c => normalized.includes(c))) return true;

  return false;
};
