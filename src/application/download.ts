export function safeProjectFilename(name: string): string {
  return `${name.replaceAll(/[^\p{L}\p{N}_-]+/gu, '-').replaceAll(/^-+|-+$/g, '') || 'pastel-park'}.park.json`;
}

/** Starts a local JSON download without sending its contents to a server. */
export function downloadJsonFile(json: string, filename: string): boolean {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
  return true;
}

export function downloadProjectJson(json: string, projectName: string): boolean {
  return downloadJsonFile(json, safeProjectFilename(projectName));
}
