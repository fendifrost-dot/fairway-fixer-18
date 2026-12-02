ALTER TABLE public.clients
  ADD COLUMN ssn_full text,
  ADD COLUMN dl_number text,
  ADD COLUMN dl_state text,
  ADD COLUMN dl_expiration date;