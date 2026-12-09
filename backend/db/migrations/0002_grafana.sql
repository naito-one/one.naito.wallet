-- Grafana reads the statistics as the `grafana` role, and nothing else. An operator creates the role by hand, and a server without one skips this
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'grafana') THEN
    GRANT USAGE ON SCHEMA public TO grafana;
    GRANT SELECT ON stats_requests, stats_failures, stats_active TO grafana;
  END IF;
END
$$;
