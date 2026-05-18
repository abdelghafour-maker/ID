
import {ValidateInspectionDataInput} from '@/ai/flows/inspection-data-validator';

export function generateInspectionFile(type: 'p' | 'o' | 'f' | 's' | 'r', data: ValidateInspectionDataInput): { fileName: string, content: string } {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const baseName = `inspection_${data.vehicle.vin}_${timestamp}`;
  let content = '';
  let ext = '';

  const plInfo = data.protocol === 'PL' ? `MATERIAL_NO=${data.vehicle.materialNumber || ''}\nCRC_NO=${data.vehicle.crcNumber || ''}\n` : '';
  const categoryInfo = `CATEGORY=${data.overallCondition.replace('Category: ', '')}\n`;

  switch (type) {
    case 'p': // Preliminary
      ext = '.p';
      content = `[PRELIMINARY_DATA]\nPROTOCOL=${data.protocol}\n${categoryInfo}VIN=${data.vehicle.vin}\nMAKE=${data.vehicle.make}\nMODEL=${data.vehicle.model}\nYEAR=${data.vehicle.year}\n${plInfo}DATE=${data.inspectionDate}\nOWNER=${data.inspectorName}`;
      break;
    case 'o': // Observations
      ext = '.o';
      content = `[OBSERVATIONS]\n${categoryInfo}${data.inspectionItems.map(item => `${item.component}=${item.status}|${item.notes || ''}`).join('\n')}\nOVERALL_CONDITION=${data.overallCondition}`;
      break;
    case 'f': // Final
      ext = '.f';
      content = `[FINAL_REPORT]\n${categoryInfo}STATUS=READY\nCERTIFIED_BY=${data.inspectorName}\nTIMESTAMP=${new Date().toISOString()}`;
      break;
    case 's': // Statistics/Measurements
      ext = '.s';
      content = `[STATISTICS]\n${categoryInfo}ODOMETER=${data.vehicle.odometer}\n${data.inspectionItems.filter(i => i.measurement).map(i => `${i.component}_VAL=${i.measurement}`).join('\n')}`;
      break;
    case 'r': // Report (Full Text)
      ext = '.r';
      content = `TECHNICAL INSPECTION REPORT (${data.protocol})\n--------------------------\nClassification: ${data.overallCondition.replace('Category: ', '')}\nVehicle: ${data.vehicle.year} ${data.vehicle.make} ${data.vehicle.model}\nVIN: ${data.vehicle.vin}\n${data.protocol === 'PL' ? `Material No: ${data.vehicle.materialNumber}\nCRC No: ${data.vehicle.crcNumber}\n` : ''}Odometer: ${data.vehicle.odometer}\nInspector: ${data.inspectorName}\nCondition: ${data.overallCondition}\n\nComponents Summary:\n${data.inspectionItems.map(i => `- ${i.component}: ${i.status} (${i.measurement || 'No measurement'})`).join('\n')}`;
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
