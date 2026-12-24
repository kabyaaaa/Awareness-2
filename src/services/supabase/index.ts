/**
 * Centralized browser-side Supabase integration entry point.
 * All client services should import from here rather than calling createClient().
 */
export { getSupabaseClient, isSupabaseReady } from './client';
export {
  DB_RPCS,
  DB_TABLES,
  STORAGE_BUCKETS,
  type DbRpcName,
  type DbTableName,
  type StorageBucketName,
} from './schema';
