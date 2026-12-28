import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core'

export const rooms = sqliteTable('rooms', {
  code: text('code').primaryKey(),
  version: integer('version').notNull(),
  updated: integer('updated').notNull(),
  state: text('state').notNull(),
}, table => [index('rooms_updated').on(table.updated)])

// An empty answer counts participations with at least one correct answer.
export const answerCounts = sqliteTable('answer_counts', {
  topic: text('topic').notNull(),
  answer: text('answer').notNull(),
  uses: integer('uses').notNull(),
}, table => [primaryKey({ columns: [table.topic, table.answer] })])
