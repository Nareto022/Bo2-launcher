import JSZip from 'jszip';
import type { GeneratedFile, LauncherConfig } from '../types/launcher';
import { generateAndroidProjectFiles } from './androidProjectGenerator';

export async function buildProjectZipUint8Array(config: LauncherConfig): Promise<{
  bytes: Uint8Array;
  files: GeneratedFile[];
  filename: string;
}> {
  const files = generateAndroidProjectFiles(config);
  const zip = new JSZip();
  const folderName = config.appName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'bo2-launcher';

  for (const file of files) {
    zip.file(`${folderName}/${file.path}`, file.content);
  }

  const bytes = await zip.generateAsync({ type: 'uint8array' });
  return {
    bytes,
    files,
    filename: `${folderName}-android.zip`,
  };
}

export async function downloadProjectZip(config: LauncherConfig): Promise<string> {
  const { bytes, filename } = await buildProjectZipUint8Array(config);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return filename;
}
