export interface Env {
  DB: D1Database;
  SEED: 'demo' | 'fixtures';
  // Real vendor channels (Phase 4). Each is off until its secrets are set (`wrangler pages secret put …`); until
  // then the routes answer 404 and everything stays simulated in the outbox.
  /** Zalo Official Account: the app id and the OA secret key check each webhook call at /api/hooks/zalo. */
  ZALO_APP_ID?: string;
  ZALO_OA_SECRET?: string;
  /** With it, the outbox's Zalo messages also go out through Zalo's OA API (server/dispatch.ts). */
  ZALO_OA_ACCESS_TOKEN?: string;
  /** The association's own Zalo user id (it follows the OA): where "Zalo của Hội" messages go (FR-45). */
  ZALO_ASSOCIATION_USER_ID?: string;
  /** SMS gateway: the shared secret it sends to /api/hooks/sms (`Authorization: Bearer …`). */
  SMS_WEBHOOK_SECRET?: string;
  /** With both, the outbox's texts are posted to the gateway as `{ to, text }`; without them they stay there. */
  SMS_GATEWAY_URL?: string;
  SMS_GATEWAY_TOKEN?: string;
}
