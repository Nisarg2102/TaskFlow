-- Executed only by the fresh, dedicated demo PostgreSQL container.
CREATE TABLE public.taskflow_demo_marker (
  marker text PRIMARY KEY CHECK (marker = 'taskflow-isolated-demo-v1'),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO public.taskflow_demo_marker (marker)
VALUES ('taskflow-isolated-demo-v1');
