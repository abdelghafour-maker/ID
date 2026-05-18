
import {ValidateInspectionDataInput} from '@/ai/flows/inspection-data-validator';

/**
 * Formats a date to DDMMYYYYHHMMSS
 */
export function formatTechnicalTimestamp(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(date.getDate())}${pad(date.getMonth() + 1)}${date.getFullYear()}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

/**
 * Formats a CRC timestamp from the full technical timestamp
 * Rule based on user examples: Year 2026 -> 2036.
 * It seems to be 2000 + (Year - 2000 + 10) = 2010 + (Year - 2000)
 */
export function formatCRCTimestamp(techTimestamp: string): string {
  if (!techTimestamp || techTimestamp.length < 8) return "2024";
  const yearStr = techTimestamp.substring(4, 8);
  const year = parseInt(yearStr);
  const crcYear = 2010 + (year - 2000); // 2026 -> 2036
  return crcYear.toString();
}

export function generateInspectionFile(type: 'p' | 'o' | 'f' | 's' | 'r' | 'g', data: ValidateInspectionDataInput): { fileName: string, content: string } {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const techTimestamp = formatTechnicalTimestamp(new Date());
  const crcTimestamp = formatCRCTimestamp(techTimestamp);
  const baseName = `inspection_${data.vehicle.vin}_${timestamp}`;
  const material = data.vehicle.materialNumber || '';
  const crc = data.vehicle.crcNumber || '';
  const category = type.toUpperCase();
  
  let content = '';
  let ext = `.${type.toLowerCase()}`;

  switch (type.toLowerCase()) {
    case 'r':
      content = `[MESURES]\n0401=-02.4\n0403=${techTimestamp}\n0320=${material}.R\n[CRC]\n0401=735\n0403=${crcTimestamp}\n0320=${crc}`;
      break;
    case 's':
      content = `[MESURES]\n0410=072\n0411=073\n0412=001\n0413=085\n0414=086\n0415=001\n0416=${techTimestamp}\n0320=${material}.S\n[CRC]\n0410=308\n0411=311\n0412=291\n0413=319\n0414=322\n0415=291\n0416=${crcTimestamp}\n0320=${crc}`;
      break;
    case 'f':
      content = `[MESURES]\n1106=${techTimestamp}\n1206=${techTimestamp}\n1135=${techTimestamp}\n1235=${techTimestamp}\n1258=${techTimestamp}\n1007=${techTimestamp}\n0320=${material}.F\n[CRC]\n1106=${crcTimestamp}\n1206=${crcTimestamp}\n1135=${crcTimestamp}\n1235=${crcTimestamp}\n1258=${crcTimestamp}\n1007=${crcTimestamp}\n0320=${crc}`;
      break;
    case 'o':
      content = `[MESURES]\n0530=0\n0531=000\n0532=0000\n0533=0.39\n0534=0.49\n0535=0.63\n0536=0.70\n0537=0.51\n0538=0.54\n0539=3.00\n0540=1\n0541=0\n0542=1\n0543=${techTimestamp}\n0320=${material}.O\n[CRC]\n0530=48\n0531=288\n0532=480\n0533=521\n0534=524\n0535=506\n0536=497\n0537=495\n0538=507\n0539=479\n0540=49\n0541=48\n0542=49\n0543=${crcTimestamp}\n0320=${crc}`;
      break;
    case 'p':
      content = `[MESURES]\n0491=01.5\n0493=01.8\n0494=${techTimestamp}\n0320=${material}.P\n[CRC]\n0491=412\n0493=415\n0494=${crcTimestamp}\n0320=${crc}`;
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
