import type { RetentionChoice } from './retainedKittenDecision';
/**
 * Builds the database payload for saving a kitten.
 * Only fields the caller actually passed are written, so a form that edits
 * a few fields never clears the others (birth weight, complication, buyer...).
 */
import type { KittenStatus } from './kittenStatus';

export interface KittenPayloadInput {
  retentionChoice?: RetentionChoice;
  litterId: string;
  name?: string;
  gender?: 'male' | 'female' | null;
  color?: string;
  colorCode?: string | null;
  emsCode?: string;
  status?: KittenStatus;
  reservedBy?: string;
  notes?: string;
  birthWeight?: number | null;
  complicationType?: string | null;
  complicationNotes?: string | null;
}

export interface KittenRowPayload {
  retention_choice?: RetentionChoice;
  litter_id: string;
  name?: string | null;
  gender?: string | null;
  color?: string | null;
  color_code?: string | null;
  ems_code?: string | null;
  status?: string;
  reserved_by?: string | null;
  notes?: string | null;
  birth_weight?: number | null;
  complication_type?: string | null;
  complication_notes?: string | null;
  in_breeding?: boolean;
}

export function kittenToDb(kitten: KittenPayloadInput): KittenRowPayload {
  const row: KittenRowPayload = { litter_id: kitten.litterId };
  if (kitten.retentionChoice !== undefined) row.retention_choice = kitten.retentionChoice;
  if (kitten.name !== undefined) row.name = kitten.name || null;
  if (kitten.gender !== undefined) row.gender = kitten.gender || null;
  if (kitten.color !== undefined) row.color = kitten.color || null;
  if (kitten.colorCode !== undefined) row.color_code = kitten.colorCode || null;
  if (kitten.emsCode !== undefined) row.ems_code = kitten.emsCode || null;
  if (kitten.status !== undefined) row.status = kitten.status || 'available';
  if (kitten.status === 'keeping') row.in_breeding = true;
  if (kitten.reservedBy !== undefined) row.reserved_by = kitten.reservedBy.trim(); // '' clears it; the database moves the value to the owner-only table
  if (kitten.notes !== undefined) row.notes = kitten.notes || null;
  if (kitten.birthWeight !== undefined) row.birth_weight = kitten.birthWeight || null;
  if (kitten.complicationType !== undefined) row.complication_type = kitten.complicationType || null;
  if (kitten.complicationNotes !== undefined) row.complication_notes = kitten.complicationNotes || null;
  return row;
}
