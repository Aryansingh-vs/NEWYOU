import { integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import type { Diagnosis, Revision } from '@/lib/types'

export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  locale: text('locale').notNull().default('en'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const goals = pgTable('goals', {
  id: uuid('id').primaryKey(),
  profileId: uuid('profile_id').notNull(),
  title: text('title').notNull(),
  why: text('why').notNull(),
  icon: text('icon').notNull().default('mind'),
  targetPerWeek: integer('target_per_week').notNull().default(3),
  tinyVersion: text('tiny_version').notNull(),
  ifThen: text('if_then').notNull(),
  attempt: integer('attempt').notNull().default(1),
  status: text('status').notNull().default('active'),
  revisions: jsonb('revisions').$type<Revision[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const checkins = pgTable('checkins', {
  id: uuid('id').primaryKey(),
  goalId: uuid('goal_id').notNull(),
  profileId: uuid('profile_id').notNull(),
  status: text('status').notNull(),
  note: text('note').notNull().default(''),
  diagnosis: jsonb('diagnosis').$type<Diagnosis | null>(),
  resolvedAction: text('resolved_action'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const messages = pgTable('messages', {
  id: text('id').primaryKey(),
  profileId: uuid('profile_id').notNull(),
  role: text('role').notNull(),
  parts: jsonb('parts').$type<Array<Record<string, unknown>>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
