export function isMobileDevice(device = navigator) {
  return device.userAgentData?.mobile === true
    || /Android|iPhone|iPad|iPod|Mobile/i.test(device.userAgent)
    || (/Macintosh/i.test(device.userAgent) && device.maxTouchPoints > 1);
}

export function isWorkspaceAccount(account) {
  return account?.roles?.some(role => role === 'Admin' || role === 'Staff') === true;
}

export function deviceAccessMessage(workspace) {
  if (import.meta.env.DEV || isMobileDevice() !== workspace) return '';
  return workspace
    ? 'Admin and staff accounts can only be opened on a desktop or laptop.'
    : 'Resident accounts can only be opened on a mobile device.';
}
