import { supabase } from '@/integrations/supabase/client';
import { appLog } from '@/lib/app-log';
import { isValidHashFormat } from '@/lib/hash-utils';
import type { Tables } from '@/integrations/supabase/types';

export type MusterEntry = Tables<'musterentries'>;
export type MusterSheet = Tables<'mustersheets'>;

export type ReceiptLookup = MusterEntry & {
  mustersheets: Pick<MusterSheet, 'id' | 'title'> | null;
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
  appLog('info', 'verify', 'Loading receipt index', { creatorId });

  const { data: sheets, error: sheetsError } = await supabase
    .from('mustersheets')
    .select('id, title')
    .eq('creator_id', creatorId);

  if (sheetsError) {
    appLog('error', 'verify', 'Failed to load sheets', sheetsError);
    throw sheetsError;
  }

  const sheetMap = new Map((sheets ?? []).map((s) => [s.id, s]));
  const sheetIds = [...sheetMap.keys()];
  appLog('info', 'verify', 'Sheets loaded', { count: sheetIds.length });

  if (sheetIds.length === 0) return new Map();

  const { data: entries, error: entriesError } = await supabase
    .from('musterentries')
    .select('*')
    .in('sheet_id', sheetIds);

  if (entriesError) {
    appLog('error', 'verify', 'Failed to load entries', entriesError);
    throw entriesError;
  }

  const index = new Map<string, ReceiptLookup>();
  for (const entry of entries ?? []) {
    if (!entry.attendance_hash) continue;
    index.set(entry.attendance_hash.toLowerCase(), {
      ...entry,
      mustersheets: sheetMap.get(entry.sheet_id) ?? null,
    });
  }

  appLog('info', 'verify', 'Receipt index ready', {
    entries: entries?.length ?? 0,
    hashed: index.size,
  });

  return index;
}

/** O(1) dictionary lookup — mirrors ResultsPage's local match. */
export function lookupInReceiptIndex(
  index: Map<string, ReceiptLookup>,
  hash: string
): ReceiptLookup | null {
  return index.get(hash.toLowerCase()) ?? null;
}