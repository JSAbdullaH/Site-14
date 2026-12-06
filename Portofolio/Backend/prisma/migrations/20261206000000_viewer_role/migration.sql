-- Visitors who open the dashboard from the marketing QR code: they can look, not change.
ALTER TYPE "user_role" ADD VALUE IF NOT EXISTS 'viewer';
