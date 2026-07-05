import { supabase } from '@/integrations/supabase/client';
import { isValidHashFormat } from '@/lib/hash-utils';
import type { Tables } from '@/integrations/supabase/types';

export type MusterEntry = Tables<'musterentries'>;
export type MusterSheet = Tables<'mustersheets'>;

export type ReceiptLookup = MusterEntry & {
  mustersheets: Pick<MusterSheet, 'id' | 'name'> | null;
};

/** Pull a 64-char hex receipt hash out of scanned text or a pasted code. */
export function parseReceiptHash(raw: string): string | null {
  const embedded = raw.replace(/\s/g, '').match(/[a-fA-F0-9]{64}/);
  const hash = embedded ? embedded[0] : raw.replace(/\s/g, '');
  return isValidHashFormat(hash) ? hash : null;
}

/**
 * Build a case-insensitive hash → entry map for every sheet this creator owns.
 * Same data path as ResultsPage (RLS Policy 5); lookup is plain key matching.
 */
export async function fetchCreatorReceiptIndex(
  creatorId: string
): Promise<Map<string, ReceiptLookup>> {
  const { data: sheets, error: sheetsError } = await supabase
    .from('mustersheets')
    .select('id, name')
    .eq('creator_id', creatorId);

  if (sheetsError) throw sheetsError;

  const sheetMap = new Map((sheets ?? []).map((s) => [s.id, s]));
  const sheetIds = [...sheetMap.keys()];
  if (sheetIds.length === 0) return new Map();

  const { data: entries, error: entriesError } = await supabase
    .from('musterentries')
    .select('*')
    .in('sheet_id', sheetIds);

  if (entriesError) throw entriesError;

  const index = new Map<string, ReceiptLookup>();
  for (const entry of entries ?? []) {
    if (!entry.attendance_hash) continue;
    index.set(entry.attendance_hash.toLowerCase(), {
      ...entry,
      mustersheets: sheetMap.get(entry.sheet_id) ?? null,
    });
  }
  return index;
}

/** O(1) dictionary lookup — mirrors ResultsPage's local match. */
export function lookupInReceiptIndex(
  index: Map<string, ReceiptLookup>,
  hash: string
): ReceiptLookup | null {
  return index.get(hash.toLowerCase()) ?? null;
}