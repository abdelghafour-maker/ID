
import {ValidateInspectionDataInput} from '@/ai/flows/inspection-data-validator';

/**
 * Formats a date to DDMMYYYYHHMMSS
 */
export function formatTechnicalTimestamp(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(date.getDate())}${pad(date.getMonth() + 1)}${date.getFullYear()}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export function generateInspectionFile(type: 'p' | 'o' | 'f' | 's' | 'r' | 'S', data: ValidateInspectionDataInput): { fileName: string, content: string } {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const techTimestamp = formatTechnicalTimestamp(new Date());
  const baseName = `inspection_${data.vehicle.vin}_${timestamp}`;
  let content = '';
  let ext = '';

  const plInfo = data.protocol === 'PL' ? `MATERIAL_NO=${data.vehicle.materialNumber || ''}\nCRC_NO=${data.vehicle.crcNumber || ''}\n` : '';
  const category = data.overallCondition.replace('Category: ', '') || type.toUpperCase();
  const categoryInfo = `CATEGORY=${category}\n`;

  switch (type.toLowerCase()) {
    case 'p': // Preliminary
      ext = '.p';
      content = `[PRELIMINARY_DATA]\nPROTOCOL=${data.protocol}\n${categoryInfo}VIN=${data.vehicle.vin}\nMAKE=${data.vehicle.make}\nMODEL=${data.vehicle.model}\nYEAR=${data.vehicle.year}\n${plInfo}DATE=${data.inspectionDate}\nOWNER=${data.inspectorName}`;
      break;
    case 'o': // Observations
      ext = '.o';
      content = `[OBSERVATIONS]\n${categoryInfo}${data.inspectionItems.length > 0 ? data.inspectionItems.map(item => `${item.component}=${item.status}|${item.notes || ''}`).join('\n') : 'NO_ITEMS'}\nOVERALL_CONDITION=${data.overallCondition}`;
      break;
    case 'f': // Final
      ext = '.f';
      content = `[FINAL_REPORT]\n${categoryInfo}STATUS=READY\nCERTIFIED_BY=${data.inspectorName}\nTIMESTAMP=${new Date().toISOString()}`;
      break;
    case 's_stat': // Statistics/Measurements (Internal name to avoid conflict with 's' category)
      ext = '.s';
      content = `[STATISTICS]\n${categoryInfo}ODOMETER=${data.vehicle.odometer}\n${data.inspectionItems.filter(i => i.measurement).map(i => `${i.component}_VAL=${i.measurement}`).join('\n')}`;
      break;
    case 'r': // Technical Report R
      ext = '.r';
      content = `[MESURES]
0401=-02.4
0403=${techTimestamp}
0320=${data.vehicle.materialNumber || ''}.R
[CRC]
0401=735
0403=2058
0320=${data.vehicle.crcNumber || ''}`;
      break;
    case 's': // Technical Report S
      ext = '.s';
      content = `[MESURES]
0410=072
0411=073
0412=001
0413=085
0414=086
0415=001
0416=${techTimestamp}
0320=${data.vehicle.materialNumber || ''}.S
[CRC]
0410=308
0411=311
0412=291
0413=319
0414=322
0415=291
0416=${new Date().getFullYear()}
0320=${data.vehicle.crcNumber || ''}`;
      break;
  }

  return {
    fileName: `${baseName}${ext}`,
    content
  };
}

export function downloadFile(fileName: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
