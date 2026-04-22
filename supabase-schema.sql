-- ============================================
-- GYM DASHBOARD - Supabase Database Schema
-- ============================================
-- Run this SQL in your Supabase SQL Editor

-- 1. Profiles table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Coaches table
CREATE TABLE public.coaches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  sex TEXT NOT NULL CHECK (sex IN ('masculino', 'femenino', 'otro')),
  type TEXT NOT NULL CHECK (type IN ('coach', 'atleta_profesional')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('approved', 'pending', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Activities table (public form submissions by coaches)
CREATE TABLE public.activities (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  coach_id UUID REFERENCES public.coaches(id) ON DELETE CASCADE NOT NULL,
  reason TEXT NOT NULL,
  activity_date DATE NOT NULL,
  start_time TIME NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Admin Tasks (private to each admin, shown on calendar)
CREATE TABLE public.admin_tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  task_date DATE NOT NULL,
  task_time TIME,
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- Row Level Security (RLS)
-- ============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_tasks ENABLE ROW LEVEL SECURITY;

-- ============================================
-- Profiles policies
-- Uses auth.jwt()->'user_metadata'->>'role' to avoid
-- circular self-reference on the profiles table.
-- ============================================

-- Read: own profile OR super_admin reads all
CREATE POLICY "Users can read profiles"
  ON public.profiles FOR SELECT
  USING (
    auth.uid() = id
    OR (auth.jwt()->'user_metadata'->>'role') = 'super_admin'
  );

-- Any admin can update their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Super admin can update any profile
CREATE POLICY "Super admin can update any profile"
  ON public.profiles FOR UPDATE
  USING (
    (auth.jwt()->'user_metadata'->>'role') = 'super_admin'
  );

-- Super admin can insert profiles
CREATE POLICY "Super admin can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (
    (auth.jwt()->'user_metadata'->>'role') = 'super_admin'
  );

-- Super admin can delete profiles
CREATE POLICY "Super admin can delete profiles"
  ON public.profiles FOR DELETE
  USING (
    (auth.jwt()->'user_metadata'->>'role') = 'super_admin'
  );

-- ============================================
-- Coaches policies
-- ============================================

CREATE POLICY "Anyone can read approved coaches"
  ON public.coaches FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert coaches"
  ON public.coaches FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can update coaches"
  ON public.coaches FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Admins can delete coaches"
  ON public.coaches FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid())
  );

-- ============================================
-- Activities policies
-- ============================================

CREATE POLICY "Anyone can insert activities"
  ON public.activities FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can read activities"
  ON public.activities FOR SELECT
  USING (true);

CREATE POLICY "Admins can delete activities"
  ON public.activities FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid())
  );

-- ============================================
-- Admin Tasks policies
-- ============================================

CREATE POLICY "Owners can read own tasks"
  ON public.admin_tasks FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can insert own tasks"
  ON public.admin_tasks FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update own tasks"
  ON public.admin_tasks FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete own tasks"
  ON public.admin_tasks FOR DELETE
  USING (auth.uid() = owner_id);

-- ============================================
-- Function to auto-create profile on signup
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'admin')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- IMPORTANT: Set super admin user_metadata
-- Run this after creating your super admin account
-- so JWT policies can identify you as super_admin.
-- ============================================
-- UPDATE auth.users
-- SET raw_user_meta_data = jsonb_set(
--   COALESCE(raw_user_meta_data, '{}'::jsonb),
--   '{role}',
--   '"super_admin"'
-- )
-- WHERE email = 'jorgitotikyton@gmail.com';
