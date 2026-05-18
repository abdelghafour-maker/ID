
import {ValidateInspectionDataInput} from '@/ai/flows/inspection-data-validator';

/**
 * Formats a date to DDMMYYYYHHMMSS
 */
export function formatTechnicalTimestamp(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(date.getDate())}${pad(date.getMonth() + 1)}${date.getFullYear()}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export function generateInspectionFile(type: 'p' | 'o' | 'f' | 's' | 'r' | 'g' | 'O', data: ValidateInspectionDataInput): { fileName: string, content: string } {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const techTimestamp = formatTechnicalTimestamp(new Date());
  const baseName = `inspection_${data.vehicle.vin}_${timestamp}`;
  let content = '';
  let ext = '';

  const plInfo = data.protocol === 'PL' ? `MATERIAL_NO=${data.vehicle.materialNumber || ''}\nCRC_NO=${data.vehicle.crcNumber || ''}\n` : '';
  const category = data.overallCondition.replace('Category: ', '') || type.toUpperCase();
  const categoryInfo = `CATEGORY=${category}\n`;

  switch (type.toLowerCase()) {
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
0416=2026
0320=${data.vehicle.crcNumber || ''}`;
      break;
    case 'f': // Technical Report F
      ext = '.f';
      content = `[MESURES]
0422=0703
0425=0458
0426=1161
0427=${techTimestamp}
0430=251
0431=235
0432=251
0433=235
0434=006
0438=149
0439=119
0440=149
0441=119
0442=020
0446=065
0450=${techTimestamp}
0460=157
0461=127
0463=157
0464=127
0465=024
0468=${techTimestamp}
0320=${data.vehicle.materialNumber || ''}.F
[CRC]
0422=506
0425=535
0426=505
0427=2058
0430=303
0431=311
0432=303
0433=311
0434=306
0438=324
0439=318
0440=324
0441=318
0442=292
0446=315
0450=2058
0460=320
0461=314
0463=320
0464=314
0465=304
0468=2058
0320=${data.vehicle.crcNumber || ''}`;
      break;
    case 'o': // Technical Report O (Opacity)
      ext = '.o';
      content = `[MESURES]
0530=0
0531=000
0532=0000
0533=0.39
0534=0.49
0535=0.63
0536=0.70
0537=0.51
0538=0.54
0539=3.00
0540=1
0541=0
0542=1
0543=${techTimestamp}
0320=${data.vehicle.materialNumber || ''}.O
[CRC]
0530=48
0531=288
0532=480
0533=521
0534=524
0535=506
0536=497
0537=495
0538=507
0539=479
0540=49
0541=48
0542=49
0543=2010
0320=${data.vehicle.crcNumber || ''}`;
      break;
    case 'p':
      ext = '.p';
      content = `[PRELIMINARY_DATA]\nPROTOCOL=${data.protocol}\n${categoryInfo}VIN=${data.vehicle.vin}\nMAKE=${data.vehicle.make}\nMODEL=${data.vehicle.model}\nYEAR=${data.vehicle.year}\n${plInfo}DATE=${data.inspectionDate}\nOWNER=${data.inspectorName}`;
      break;
    default:
      ext = `.${type.toLowerCase()}`;
      content = `[DATA]\nCATEGORY=${category}\nMATERIAL=${data.vehicle.materialNumber || ''}\nCRC=${data.vehicle.crcNumber || ''}\nTIMESTAMP=${techTimestamp}`;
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
