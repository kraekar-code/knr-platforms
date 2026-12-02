import { boolean, doublePrecision, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, uuid } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const searches = pgTable("searches", {
  id: uuid("id").primaryKey().defaultRandom(),
  queryLocation: text("query_location").notNull(),
  resolvedLocation: text("resolved_location").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  radiusKm: integer("radius_km").notNull(),
  category: text("category").notNull(),
  capped: boolean("capped").notNull().default(false),
  createdAt: createdAt(),
});

export type BusinessStatus = "new" | "selected" | "dismissed";

export const businesses = pgTable("businesses", {
  id: uuid("id").primaryKey().defaultRandom(),
  placeId: text("place_id").notNull().unique(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  phone: text("phone"),
  websiteUri: text("website_uri"),
  rating: real("rating"),
  reviewCount: integer("review_count"),
  types: text("types").array().notNull().default([]),
  googleMapsUri: text("google_maps_uri").notNull(),
  status: text("status").$type<BusinessStatus>().notNull().default("new"),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const searchResults = pgTable(
  "search_results",
  {
    searchId: uuid("search_id")
      .notNull()
      .references(() => searches.id, { onDelete: "cascade" }),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    distanceKm: real("distance_km").notNull(),
  },
  (t) => [primaryKey({ columns: [t.searchId, t.businessId] })],
);

export type AnalysisStatus = "queued" | "running" | "done" | "failed";
export type SiteKindColumn = "none" | "social" | "broken" | "website";
export type FailureCode = "blocked" | "timeout" | "judge_invalid" | "error";

export const analyses = pgTable(
  "analyses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    status: text("status").$type<AnalysisStatus>().notNull(),
    siteKind: text("site_kind").$type<SiteKindColumn>(),
    designScore: integer("design_score"),
    contentScore: integer("content_score"),
    redesignScore: integer("redesign_score"),
    designLabel: text("design_label"),
    contentLabel: text("content_label"),
    reasons: jsonb("reasons").$type<string[]>().notNull().default([]),
    facts: jsonb("facts"),
    captures: jsonb("captures").$type<Record<string, string>>(),
    /** How many times a worker has started this analysis. */
    attempts: integer("attempts").notNull().default(0),
    failureCode: text("failure_code").$type<FailureCode>(),
    failureDetail: text("failure_detail"),
    finalUrl: text("final_url"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("analyses_status_created_idx").on(t.status, t.createdAt), index("analyses_business_created_idx").on(t.businessId, t.createdAt.desc())],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ip: text("ip").notNull(),
    succeeded: boolean("succeeded").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("login_attempts_ip_created_idx").on(t.ip, t.createdAt)],
);
