ALTER TABLE "articles"
  ADD COLUMN IF NOT EXISTS "meta_title" text,
  ADD COLUMN IF NOT EXISTS "meta_description" text,
  ADD COLUMN IF NOT EXISTS "og_title" text,
  ADD COLUMN IF NOT EXISTS "og_description" text,
  ADD COLUMN IF NOT EXISTS "seo_keywords" text[];
