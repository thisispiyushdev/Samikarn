-- Supabase Schema for Samikaran Backend
-- Please execute this query in your Supabase project's SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.admins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image TEXT,
  status TEXT DEFAULT 'Active',
  date TEXT,
  location TEXT,
  stats JSONB,
  full_content TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.media (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  type TEXT DEFAULT 'image',
  category TEXT DEFAULT 'general',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscribers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'Active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'Unread',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  address TEXT,
  phone TEXT,
  email TEXT,
  impact_stats JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert a default admin for initial login
-- Change the email and password_hash (this hash corresponds to "heyitsmevivek@79030") if needed.
INSERT INTO public.admins (name, email, password_hash, role) 
VALUES ('Vivek (Master Admin)', 'vivek@samikaran.org', '$2a$10$HiHi28TKEvw4T9gxTUK4seXQJB4i0.g.vTWMsOziPaFdVduP6xwYm', 'superadmin')
ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'superadmin', name = EXCLUDED.name;

-- Disable Row Level Security temporarily to easily migrate and test the backend without policies
ALTER TABLE public.admins DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.media DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscribers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  razorpay_order_id TEXT UNIQUE NOT NULL,
  razorpay_payment_id TEXT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  contact TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  pan_number TEXT,
  status TEXT DEFAULT 'Pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.donations DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.failed_donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  razorpay_order_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  contact TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  pan_number TEXT,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.failed_donations DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  media TEXT,
  link TEXT,
  date TEXT,
  type TEXT,
  "fullContent" TEXT,
  stats JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ensure all necessary columns exist on reports if it was created manually
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS media TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS link TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS date TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS type TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS "fullContent" TEXT;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS stats JSONB;

ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  media TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.announcements DISABLE ROW LEVEL SECURITY;

-- Ensure all necessary columns exist on media if it was created manually
ALTER TABLE public.media ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.media ADD COLUMN IF NOT EXISTS "mainImage" TEXT;
ALTER TABLE public.media ADD COLUMN IF NOT EXISTS gallery JSONB;
ALTER TABLE public.media ADD COLUMN IF NOT EXISTS link TEXT;
ALTER TABLE public.media ALTER COLUMN url DROP NOT NULL;

CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT,
  text TEXT NOT NULL,
  avatar TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.testimonials DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.causes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.causes DISABLE ROW LEVEL SECURITY;

-- Dynamic Featured Event Page (legacy single-event fallback)
CREATE TABLE IF NOT EXISTS public.featured_event (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug_key TEXT UNIQUE NOT NULL DEFAULT 'active',
  content JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.featured_event DISABLE ROW LEVEL SECURITY;

-- Multi-Event CMS (supports Udaan + unlimited future events across Navbar, Impact & Media)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  show_in_navbar BOOLEAN DEFAULT FALSE,
  show_in_impact BOOLEAN DEFAULT TRUE,
  show_in_media BOOLEAN DEFAULT TRUE,
  content JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.events DISABLE ROW LEVEL SECURITY;

-- Student / Participant Registrations for the Featured Event
CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_slug TEXT DEFAULT 'udaan',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  institution TEXT,
  category TEXT,
  city TEXT,
  interests TEXT,
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.event_registrations DISABLE ROW LEVEL SECURITY;
