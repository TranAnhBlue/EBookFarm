export const getUploadFileUrl = (apiBaseUrl, fileUrl) => {
  if (!fileUrl || fileUrl.startsWith('http')) {
    return fileUrl;
  }

  return `${apiBaseUrl.replace(/\/api$/, '')}${fileUrl}`;
};

export const getRelativeUploadPath = (apiBaseUrl, fileUrl) => {
  const serverUrl = apiBaseUrl.replace(/\/api$/, '');
  return fileUrl.startsWith(serverUrl) ? fileUrl.slice(serverUrl.length) : fileUrl;
};
