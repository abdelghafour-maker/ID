'use server';
/**
 * @fileOverview This file defines a Genkit flow for validating vehicle inspection data against industry norms and suggesting corrections.
 *
 * - validateInspectionData - A function that validates the provided vehicle inspection data using AI.
 * - ValidateInspectionDataInput - The input type for the validateInspectionData function.
 * - ValidateInspectionDataOutput - The return type for the validateInspectionData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Input Schema
const VehicleDetailsSchema = z.object({
  make: z.string().describe('The make of the vehicle (e.g., Toyota, Ford).'),
  model: z.string().describe('The model of the vehicle (e.g., Camry, F-150).'),
  vin: z.string().describe('The Vehicle Identification Number.'),
  year: z.number().int().describe('The manufacturing year of the vehicle.'),
  odometer: z.number().int().describe('Current odometer reading in kilometers or miles.'),
  licensePlate: z.string().optional().describe('The license plate number of the vehicle.'),
  vehicleType: z.enum(['car', 'truck', 'motorcycle', 'bus']).describe('Type of the vehicle.'),
  materialNumber: z.string().optional().describe('Special material number used in PL protocol.'),
  crcNumber: z.string().optional().describe('CRC reference number used in PL protocol.'),
});

const InspectionItemSchema = z.object({
  component: z.string().describe('Name of the component being inspected (e.g., Tires, Brakes, Engine).'),
  status: z.enum(['pass', 'fail', 'warning', 'not_applicable']).describe('Status of the inspection for this component.'),
  measurement: z.string().optional().describe('Any relevant measurement (e.g., "7mm tread depth", "200 PSI").'),
  notes: z.string().optional().describe('Inspector notes for the component.'),
});

const ValidateInspectionDataInputSchema = z.object({
  vehicle: VehicleDetailsSchema.describe('Details of the vehicle being inspected.'),
  protocol: z.string().optional().describe('The protocol used (e.g., PL, VL1, VL2).'),
  inspectionDate: z.string().datetime().describe('The date and time of the inspection in ISO 8601 format.'),
  inspectorName: z.string().describe('The name of the inspector.'),
  inspectionItems: z.array(InspectionItemSchema).describe('A list of detailed inspection results for various components.'),
  overallCondition: z.string().describe('Overall assessment of the vehicle condition.'),
  previousInspectionReport: z.string().optional().describe('Previous inspection report text for historical context, if available.'),
});

export type ValidateInspectionDataInput = z.infer<typeof ValidateInspectionDataInputSchema>;

// Output Schema
const AnomalySchema = z.object({
  component: z.string().describe('The component where the anomaly was detected.'),
  description: z.string().describe('A description of the anomaly found.'),
  severity: z.enum(['low', 'medium', 'high', 'critical']).describe('The severity of the anomaly.'),
  suggestedCorrection: z.string().optional().describe('A suggested correction or action for the anomaly.'),
});

const ValidateInspectionDataOutputSchema = z.object({
  isValid: z.boolean().describe('True if no major anomalies or inconsistencies were found, false otherwise.'),
  validationReport: z.string().describe('A comprehensive report detailing the validation process, including findings and overall assessment.'),
  anomalies: z.array(AnomalySchema).describe('A list of specific anomalies or inconsistencies detected in the inspection data.'),
  suggestions: z.array(z.string()).describe('General suggestions or best practices based on the inspection data.'),
});

export type ValidateInspectionDataOutput = z.infer<typeof ValidateInspectionDataOutputSchema>;

// Wrapper function
export async function validateInspectionData(input: ValidateInspectionDataInput): Promise<ValidateInspectionDataOutput> {
  return inspectionDataValidatorFlow(input);
}

// Prompt Definition
const validateInspectionDataPrompt = ai.definePrompt({
  name: 'validateInspectionDataPrompt',
  input: {schema: ValidateInspectionDataInputSchema},
  output: {schema: ValidateInspectionDataOutputSchema},
  prompt: `You are an AI expert in vehicle technical inspections, tasked with validating inspection data.
Your goal is to identify anomalies, inconsistencies, or deviations from industry norms and best practices for vehicle safety and performance.
Consider the provided vehicle details, protocol ({{protocol}}), and inspection results.

---
Vehicle Details:
Make: {{{vehicle.make}}}
Model: {{{vehicle.model}}}
VIN: {{{vehicle.vin}}}
Year: {{{vehicle.year}}}
Odometer: {{{vehicle.odometer}}}
Vehicle Type: {{{vehicle.vehicleType}}}
{{#if vehicle.materialNumber}}Material Number: {{{vehicle.materialNumber}}}{{/if}}
{{#if vehicle.crcNumber}}CRC Number: {{{vehicle.crcNumber}}}{{/if}}

Inspection Date: {{{inspectionDate}}}
Inspector Name: {{{inspectorName}}}

Inspection Items:
{{#each inspectionItems}}
- Component: {{{component}}}
  Status: {{{status}}}
  {{#if measurement}}Measurement: {{{measurement}}}{{/if}}
  {{#if notes}}Notes: {{{notes}}}{{/if}}
{{/each}}

Overall Condition: {{{overallCondition}}}
---

Based on the above data, perform a thorough validation. If the protocol is PL, pay special attention to industrial standards. Summarize findings in the validationReport.`,
});

// Flow Definition
const inspectionDataValidatorFlow = ai.defineFlow(
  {
    name: 'inspectionDataValidatorFlow',
    inputSchema: ValidateInspectionDataInputSchema,
    outputSchema: ValidateInspectionDataOutputSchema,
  },
  async (input) => {
    const {output} = await validateInspectionDataPrompt(input);
    return output!;
  }
);
