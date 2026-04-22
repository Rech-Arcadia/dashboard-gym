-- Migration: add time to admin_tasks
-- Run this once in the Supabase SQL editor.
ALTER TABLE public.admin_tasks
  ADD COLUMN IF NOT EXISTS task_time TIME;
