-- Lets the `grafana` role count the accounts and read the open beta's seats taken. On `users` it gets only `id`, which is enough to count rows
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'grafana') THEN
    GRANT SELECT (id) ON users TO grafana;
    GRANT SELECT ON open_beta TO grafana;
  END IF;
END
$$;
