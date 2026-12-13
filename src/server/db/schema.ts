import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull(),
    displayName: text('display_name'),
    preferredLocale: text('preferred_locale').notNull().default('en'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('users_email_idx').on(table.email)],
);

export const authSessions = pgTable(
  'auth_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    clientType: text('client_type').notNull().default('web'),
    deviceLabel: text('device_label'),
    expiresAt: bigint('expires_at_ms', { mode: 'number' }).notNull(),
    revokedAt: bigint('revoked_at_ms', { mode: 'number' }),
    lastSeenAt: bigint('last_seen_at_ms', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('auth_sessions_token_hash_idx').on(table.tokenHash),
    index('auth_sessions_user_id_idx').on(table.userId),
  ],
);

export const otpChallenges = pgTable(
  'otp_challenges',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull(),
    purpose: text('purpose').notNull(),
    nonce: text('nonce').notNull(),
    codeHash: text('code_hash').notNull(),
    attemptsCount: integer('attempts_count').notNull().default(0),
    expiresAt: bigint('expires_at_ms', { mode: 'number' }).notNull(),
    consumedAt: bigint('consumed_at_ms', { mode: 'number' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('otp_challenges_nonce_idx').on(table.nonce),
    index('otp_challenges_email_idx').on(table.email),
  ],
);

export const teams = pgTable(
  'teams',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    ownerUserId: uuid('owner_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    ownerEmail: text('owner_email').notNull(),
    plan: text('plan').notNull().default('team15'),
    seatLimit: integer('seat_limit').notNull().default(15),
    seatsUsed: integer('seats_used').notNull().default(0),
    stripeSessionId: text('stripe_session_id'),
    expiresAt: bigint('expires_at_ms', { mode: 'number' }).notNull(),
    revokedAt: bigint('revoked_at_ms', { mode: 'number' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('teams_stripe_session_idx').on(table.stripeSessionId)],
);

export const entitlements = pgTable(
  'entitlements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    email: text('email'),
    plan: text('plan').notNull(),
    provider: text('provider').notNull(),
    externalId: text('external_id').notNull(),
    stripeCustomerId: text('stripe_customer_id'),
    subscriptionId: text('subscription_id'),
    teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
    startsAt: bigint('starts_at_ms', { mode: 'number' }).notNull(),
    expiresAt: bigint('expires_at_ms', { mode: 'number' }).notNull(),
    revokedAt: bigint('revoked_at_ms', { mode: 'number' }),
    revokeReason: text('revoke_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('entitlements_provider_external_idx').on(
      table.provider,
      table.externalId,
    ),
    index('entitlements_user_id_idx').on(table.userId),
    index('entitlements_email_idx').on(table.email),
    index('entitlements_team_id_idx').on(table.teamId),
  ],
);

export const teamMembers = pgTable(
  'team_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull().default('member'),
    seatCodeId: uuid('seat_code_id'),
    joinedAt: bigint('joined_at_ms', { mode: 'number' }).notNull(),
    revokedAt: bigint('revoked_at_ms', { mode: 'number' }),
  },
  (table) => [
    uniqueIndex('team_members_team_user_idx').on(table.teamId, table.userId),
    index('team_members_user_idx').on(table.userId),
  ],
);

export const teamSeatCodes = pgTable(
  'team_seat_codes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    cohortLabel: text('cohort_label'),
    maxUses: integer('max_uses').notNull().default(15),
    usesCount: integer('uses_count').notNull().default(0),
    expiresAt: bigint('expires_at_ms', { mode: 'number' }).notNull(),
    revokedAt: bigint('revoked_at_ms', { mode: 'number' }),
    createdAt: bigint('created_at_ms', { mode: 'number' }).notNull(),
  },
  (table) => [
    uniqueIndex('team_seat_codes_code_idx').on(table.code),
    index('team_seat_codes_team_id_idx').on(table.teamId),
  ],
);

export const userProgressSnapshots = pgTable('user_progress_snapshots', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  stateJson: jsonb('state_json').$type<Record<string, unknown>>().notNull(),
  revision: integer('revision').notNull().default(1),
  updatedAt: bigint('updated_at_ms', { mode: 'number' }).notNull(),
});

export const readinessReports = pgTable(
  'readiness_reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reportCode: text('report_code').notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    candidateName: text('candidate_name').notNull(),
    source: text('source').notNull().default('device_snapshot'),
    summaryJson: jsonb('summary_json').$type<Record<string, unknown>>().notNull(),
    createdAt: bigint('created_at_ms', { mode: 'number' }).notNull(),
  },
  (table) => [
    uniqueIndex('readiness_reports_code_idx').on(table.reportCode),
    index('readiness_reports_user_idx').on(table.userId),
  ],
);

export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    provider: text('provider').notNull(),
    externalEventId: text('external_event_id').notNull(),
    eventType: text('event_type').notNull(),
    processedAt: bigint('processed_at_ms', { mode: 'number' }).notNull(),
  },
  (table) => [
    uniqueIndex('webhook_events_provider_event_idx').on(
      table.provider,
      table.externalEventId,
    ),
  ],
);

export const funnelDailyMetrics = pgTable(
  'funnel_daily_metrics',
  {
    day: text('day').notNull(),
    event: text('event').notNull(),
    count: integer('count').notNull().default(0),
    updatedAt: bigint('updated_at_ms', { mode: 'number' }).notNull(),
  },
  (table) => [
    uniqueIndex('funnel_daily_metrics_day_event_idx').on(
      table.day,
      table.event,
    ),
  ],
);

export const adminReportSubscriptions = pgTable('admin_report_subscriptions', {
  reportKey: text('report_key').primaryKey(),
  recipientEmail: text('recipient_email').notNull(),
  unsubscribedAt: bigint('unsubscribed_at_ms', { mode: 'number' }),
  lastSentDay: text('last_sent_day'),
  updatedAt: bigint('updated_at_ms', { mode: 'number' }).notNull(),
});
