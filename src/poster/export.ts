import { canExport, type SimResult } from '../engine';
import { downloadFile } from '../ui/download';

export function posterBlob(canvas: HTMLCanvasElement, result: SimResult) {
  if (!canExport(result.warnings)) return Promise.reject(new Error('Invalid treatment mix'));
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Canvas returned no image')), 'image/png');
  });
}

export async function downloadPoster(canvas: HTMLCanvasElement, result: SimResult, region: string, date: string) {
  const filename = 'wastesim_' + region.replace(/[<>:"/\\|?*\s]+/g, '_').slice(0, 90) + '_' + date.replaceAll('-', '') + '.png';
  downloadFile(await posterBlob(canvas, result), filename);
}

export function copyPoster(canvas: HTMLCanvasElement, result: SimResult) {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return Promise.reject(new Error('Clipboard API unavailable'));
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': posterBlob(canvas, result) })]);
}

