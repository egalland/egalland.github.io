import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'

export const rooms = sqliteTable('rooms', {
  code: text('code').primaryKey(),
  version: integer('version').notNull(),
  updated: integer('updated').notNull(),
  state: text('state').notNull(),
}, table => [index('rooms_updated').on(table.updated)])
