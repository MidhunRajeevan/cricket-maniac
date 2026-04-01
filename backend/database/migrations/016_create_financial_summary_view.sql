CREATE VIEW financial_summary AS
SELECT
  COUNT(*) FILTER (WHERE status = 'paid') AS total_paid_count,
  COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS total_collected,
  COUNT(*) FILTER (WHERE status = 'pending' OR status = 'created') AS total_pending_count,
  COALESCE(SUM(amount) FILTER (WHERE status = 'pending' OR status = 'created'), 0) AS total_pending_amount,
  COUNT(*) FILTER (WHERE status = 'failed') AS total_failed_count
FROM payments;
