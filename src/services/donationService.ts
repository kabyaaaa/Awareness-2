import type { Locale } from '../types/env';
import { buildDonationReceipt, type DonationReceipt } from '../utils/donation';
import { DB_RPCS, DB_TABLES, getSupabaseClient } from './supabase';

export interface RecordDonationInput {
  campaignSlug: string;
  campaignTitles: { en: string; ne: string };
  categorySlug: string;
  organizationName: string;
  amountNpr: number;
  supporterNote?: string;
}

/** Records a campaign donation in Supabase via create_campaign_donation RPC with safe preview fallback. */
export async function recordCampaignDonation(
  input: RecordDonationInput,
  locale: Locale,
): Promise<{ receipt: DonationReceipt; persisted: boolean }> {
  const receipt = buildDonationReceipt({
    campaignSlug: input.campaignSlug,
    campaignTitles: input.campaignTitles,
    categorySlug: input.categorySlug,
    organizationName: input.organizationName,
    amountNpr: input.amountNpr,
    supporterNote: input.supporterNote,
  });

  const client = getSupabaseClient();
  if (!client) {
    return { receipt, persisted: false };
  }

  try {
    const { data, error } = await client.rpc(DB_RPCS.createCampaignDonation, {
      p_reference_id: receipt.referenceId,
      p_campaign_slug: receipt.campaignSlug,
      p_campaign_title_en: receipt.campaignTitles.en,
      p_campaign_title_ne: receipt.campaignTitles.ne,
      p_category_slug: receipt.categorySlug,
      p_organization_name: receipt.organizationName,
      p_amount_npr: receipt.amountNpr,
      p_supporter_note: receipt.supporterNote,
      p_donor_locale: locale,
    });

    if (error || !data) {
      return { receipt, persisted: false };
    }

    const row = Array.isArray(data)
      ? (data[0] as Record<string, unknown> | undefined)
      : (data as Record<string, unknown> | undefined);

    return {
      persisted: true,
      receipt: {
        ...receipt,
        referenceId: row?.reference_id ? String(row.reference_id) : receipt.referenceId,
        createdAtIso: row?.created_at ? String(row.created_at) : receipt.createdAtIso,
      },
    };
  } catch {
    return { receipt, persisted: false };
  }
}

/** Fetches the authenticated user's persisted campaign contributions from Supabase. */
export async function listMyDonations(limit = 8): Promise<DonationReceipt[]> {
  const client = getSupabaseClient();
  if (!client) {
    return [];
  }

  try {
    const { data: sessionData } = await client.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) {
      return [];
    }

    const { data, error } = await client
      .from(DB_TABLES.campaignDonations)
      .select(
        'reference_id, campaign_slug, campaign_title_en, campaign_title_ne, category_slug, organization_name, amount_npr, supporter_note, created_at',
      )
      .eq('donor_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      referenceId: String(row.reference_id),
      campaignSlug: String(row.campaign_slug),
      campaignTitles: {
        en: String(row.campaign_title_en ?? row.campaign_slug),
        ne: String(row.campaign_title_ne ?? row.campaign_title_en ?? row.campaign_slug),
      },
      categorySlug: String(row.category_slug ?? 'civic-rights'),
      organizationName: String(row.organization_name ?? 'Nepal Civic Awareness Platform'),
      amountNpr: Number(row.amount_npr ?? 0) || 0,
      supporterNote: String(row.supporter_note ?? ''),
      createdAtIso: String(row.created_at ?? new Date().toISOString()),
    }));
  } catch {
    return [];
  }
}
