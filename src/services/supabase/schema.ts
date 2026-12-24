/**
 * Single source of truth for all Supabase PostgreSQL tables, storage buckets,
 * and guarded RPCs in the unified Nepal Civic Awareness schema.
 */

export const DB_TABLES = {
  userProfiles: 'user_profiles',
  roleAssignments: 'role_assignments',
  roleAuditLog: 'role_audit_log',
  organizationProfiles: 'organization_profiles',
  organizationVerificationRequests: 'organization_verification_requests',
  awarenessCategories: 'awareness_categories',
  tags: 'tags',
  articles: 'articles',
  articleTranslations: 'article_translations',
  articleCategories: 'article_categories',
  articleTags: 'article_tags',
  educationalPosters: 'educational_posters',
  posterTags: 'poster_tags',
  discussions: 'discussions',
  discussionComments: 'discussion_comments',
  discussionReports: 'discussion_reports',
  moderationActions: 'moderation_actions',
  reportCategories: 'report_categories',
  anonymousReports: 'anonymous_reports',
  reportAttachments: 'report_attachments',
  reportInternalNotes: 'report_internal_notes',
  reportAssignmentHistory: 'report_assignment_history',
  campaigns: 'campaigns',
  campaignTranslations: 'campaign_translations',
  campaignResources: 'campaign_resources',
  campaignActivities: 'campaign_activities',
  campaignUpdates: 'campaign_updates',
  campaignParticipations: 'campaign_participations',
  campaignImpactRecords: 'campaign_impact_records',
  impactVerifications: 'impact_verifications',
  platformSettings: 'platform_settings',
  adminAuditLogs: 'admin_audit_logs',
  campaignDonations: 'campaign_donations',
} as const;

export const STORAGE_BUCKETS = {
  awarenessPosters: 'awareness-posters',
  articleMedia: 'article-media',
  userAvatars: 'user-avatars',
  orgVerificationDocs: 'org-verification-docs',
  reportAttachments: 'report-attachments',
  campaignMedia: 'campaign-media',
} as const;

export const DB_RPCS = {
  assignUserRole: 'assign_user_role',
  reviewOrganizationVerification: 'review_organization_verification',
  applyDiscussionModeration: 'apply_discussion_moderation',
  manageAnonymousReport: 'manage_anonymous_report',
  joinCampaign: 'join_campaign',
  withdrawCampaignParticipation: 'withdraw_campaign_participation',
  verifyCampaignImpactRecord: 'verify_campaign_impact_record',
  verifyCampaignParticipant: 'verify_campaign_participant',
  getCampaignImpactSummaries: 'get_campaign_impact_summaries',
  adminUpdateUserGovernance: 'admin_update_user_governance',
  adminManageOrganization: 'admin_manage_organization',
  adminUpdatePlatformSetting: 'admin_update_platform_setting',
  adminGetOverviewMetrics: 'admin_get_overview_metrics',
  matchPublishedArticleIds: 'match_published_article_ids',
  createCampaignDonation: 'create_campaign_donation',
} as const;

export type DbTableName = (typeof DB_TABLES)[keyof typeof DB_TABLES];
export type StorageBucketName = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];
export type DbRpcName = (typeof DB_RPCS)[keyof typeof DB_RPCS];
