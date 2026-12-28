-- Signing in needs a confirmed e-mail address from here on. Accounts from before were never asked to
-- confirm theirs, so they count as confirmed instead of being locked out.
UPDATE "users" SET "email_verified" = true WHERE NOT "email_verified";
