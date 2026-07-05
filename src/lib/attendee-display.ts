export const NAME_FIELD_IDS = ['first_name', 'last_name'] as const;

export function sheetRequiresName(requiredFields: string[]): boolean {
  return NAME_FIELD_IDS.every((id) => requiredFields.includes(id));
}

/** Add or remove both name fields from a required_fields list. */
export function setNameFieldsRequired(requiredFields: string[], required: boolean): string[] {
  const rest = requiredFields.filter((id) => !NAME_FIELD_IDS.includes(id as (typeof NAME_FIELD_IDS)[number]));
  return required ? [...rest, ...NAME_FIELD_IDS] : rest;
}

/** UI label for Results, verify cards, tables. */
export function formatAttendeeName(
  firstName?: string | null,
  lastName?: string | null
): string {
  const name = [firstName, lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  return name || 'Unnamed response';
}

/** CSV Name column — empty string when no name collected. */
export function formatAttendeeNameForCsv(
  firstName?: string | null,
  lastName?: string | null
): string {
  const name = [firstName, lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  return name;
}