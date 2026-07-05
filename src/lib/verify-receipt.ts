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

/** Creator-only: find a receipt among entries on sheets this user owns (RLS Policy 5). */
export async function lookupCreatorReceipt(hash: string): Promise<ReceiptLookup | null> {
  const { data, error } = await supabase
    .from('musterentries')
    .select('*, mustersheets(id, name)')
    .eq('attendance_hash', hash)
    .maybeSingle();

  if (error) {
    console.error('[verify-receipt] lookup failed:', error);
    throw error;
  }

  return data;
}