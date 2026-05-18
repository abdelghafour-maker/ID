
import {ValidateInspectionDataInput} from '@/ai/flows/inspection-data-validator';

/**
 * Formats a date to DDMMYYYYHHMMSS
 */
export function formatTechnicalTimestamp(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(date.getDate())}${pad(date.getMonth() + 1)}${date.getFullYear()}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export function generateInspectionFile(type: 'p' | 'o' | 'f' | 's' | 'r' | 'g', data: ValidateInspectionDataInput): { fileName: string, content: string } {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const techTimestamp = formatTechnicalTimestamp(new Date());
  const baseName = `inspection_${data.vehicle.vin}_${timestamp}`;
  const material = data.vehicle.materialNumber || '';
  const crc = data.vehicle.crcNumber || '';
  const category = type.toUpperCase();
  
  let content = '';
  let ext = `.${type.toLowerCase()}`;

  switch (type.toLowerCase()) {
    case 'r':
      content = `[MESURES]\n0401=-02.4\n0403=${techTimestamp}\n0320=${material}.R\n[CRC]\n0401=735\n0403=2058\n0320=${crc}`;
      break;
    case 's':
      content = `[MESURES]\n0410=072\n0411=073\n0412=001\n0413=085\n0414=086\n0415=001\n0416=${techTimestamp}\n0320=${material}.S\n[CRC]\n0410=308\n0411=311\n0412=291\n0413=319\n0414=322\n0415=291\n0416=2026\n0320=${crc}`;
      break;
    case 'f':
      content = `[MESURES]\n0422=0703\n0425=0458\n0426=1161\n0427=${techTimestamp}\n0430=251\n0431=235\n0432=251\n0433=235\n0434=006\n0438=149\n0439=119\n0440=149\n0441=119\n0442=020\n0446=065\n0450=${techTimestamp}\n0460=157\n0461=127\n0463=157\n0464=127\n0465=024\n0468=${techTimestamp}\n0320=${material}.F\n[CRC]\n0422=506\n0425=535\n0426=505\n0427=2058\n0430=303\n0431=311\n0432=303\n0433=311\n0434=306\n0438=324\n0439=318\n0440=324\n0441=318\n0442=292\n0446=315\n0450=2058\n0460=320\n0461=314\n0463=320\n0464=314\n0465=304\n0468=2058\n0320=${crc}`;
      break;
    case 'o':
      content = `[MESURES]\n0530=0\n0531=000\n0532=0000\n0533=0.39\n0534=0.49\n0535=0.63\n0536=0.70\n0537=0.51\n0538=0.54\n0539=3.00\n0540=1\n0541=0\n0542=1\n0543=${techTimestamp}\n0320=${material}.O\n[CRC]\n0530=48\n0531=288\n0532=480\n0533=521\n0534=524\n0535=506\n0536=497\n0537=495\n0538=507\n0539=479\n0540=49\n0541=48\n0542=49\n0543=2010\n0320=${crc}`;
      break;
    case 'p':
      content = `[PRELIMINARY]\nCATEGORY=${category}\nPROTOCOL=${data.protocol}\nMATERIAL=${material}\nCRC=${crc}\nDATE=${techTimestamp}`;
      break;
    case 'g':
      content = `[GENERAL]\nCATEGORY=${category}\nPROTOCOL=${data.protocol}\nMATERIAL=${material}\nCRC=${crc}\nTIMESTAMP=${techTimestamp}`;
      break;
    default:
      content = `[DATA]\nCATEGORY=${category}\nMATERIAL=${material}\nCRC=${crc}\nTIMESTAMP=${techTimestamp}`;
  }

  return { fileName: `${baseName}${ext}`, content };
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
