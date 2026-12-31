const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/analytics (all 6 queries run in parallel for fast dashboard & analytics rendering)
router.get('/analytics', requireAuth, async (req, res) => {
  try {
    const range = req.query.range === '30d' ? '30d' : '7d';
    const days = range === '30d' ? 30 : 7;

    const [
      jobStatsRes,
      eventStatsRes,
      dailyRes,
      topJobsRes,
      sourcesRes,
      expiringRes,
      missingApplyRes,
      expiredLiveRes,
      openReportsRes,
    ] = await Promise.all([
      pool.query(
        `SELECT
          COUNT(*) FILTER (WHERE status = 'Live')::int AS live_jobs,
          COUNT(*) FILTER (WHERE status = 'Draft')::int AS drafts,
          COUNT(*) FILTER (WHERE status = 'Closed')::int AS closed_jobs,
          COALESCE(SUM(views_count), 0)::int AS total_views,
          COALESCE(SUM(apply_clicks), 0)::int AS total_apply_clicks,
          COUNT(*) FILTER (WHERE created_at >= NOW() - make_interval(days => $1))::int AS new_jobs_in_range
         FROM jobs`,
        [days]
      ),
      pool.query(
        `SELECT
          COUNT(*) FILTER (WHERE event_type = 'view')::int AS views_in_range,
          COUNT(*) FILTER (WHERE event_type = 'apply_click')::int AS clicks_in_range
         FROM job_analytics_events
         WHERE created_at >= NOW() - make_interval(days => $1)`,
        [days]
      ),
      pool.query(
        `WITH days_series AS (
          SELECT generate_series(
            (CURRENT_DATE - ($1::int - 1) * INTERVAL '1 day')::date,
            CURRENT_DATE,
            INTERVAL '1 day'
          )::date AS day
        )
        SELECT
          d.day,
          TO_CHAR(d.day, 'Dy') AS label,
          COALESCE(COUNT(e.id) FILTER (WHERE e.event_type = 'view'), 0)::int AS views,
          COALESCE(COUNT(e.id) FILTER (WHERE e.event_type = 'apply_click'), 0)::int AS clicks
        FROM days_series d
        LEFT JOIN job_analytics_events e ON DATE(e.created_at) = d.day
        GROUP BY d.day
        ORDER BY d.day ASC`,
        [days]
      ),
      pool.query(`
        SELECT j.id, j.title, c.name AS company_name, j.views_count, j.apply_clicks, j.status
        FROM jobs j
        JOIN companies c ON c.id = j.company_id
        ORDER BY j.views_count DESC, j.apply_clicks DESC
        LIMIT 5
      `),
      pool.query(
        `SELECT source, COUNT(*)::int AS count
         FROM job_analytics_events
         WHERE created_at >= NOW() - make_interval(days => $1)
         GROUP BY source
         ORDER BY count DESC`,
        [days]
      ),
      pool.query(`
        SELECT j.id, j.title, c.name AS company_name, j.deadline
        FROM jobs j
        JOIN companies c ON c.id = j.company_id
        WHERE j.status = 'Live'
          AND j.deadline IS NOT NULL
          AND j.deadline >= CURRENT_DATE
          AND j.deadline <= CURRENT_DATE + INTERVAL '3 days'
        ORDER BY j.deadline ASC
      `),
      pool.query(`
        SELECT j.id, j.title
        FROM jobs j
        WHERE j.status != 'Closed' AND (j.apply_url IS NULL OR TRIM(j.apply_url) = '' OR TRIM(j.apply_url) = 'https://')
      `),
      pool.query(`
        SELECT j.id, j.title, c.name AS company_name, j.deadline
        FROM jobs j
        JOIN companies c ON c.id = j.company_id
        WHERE j.status = 'Live' AND j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE
        ORDER BY j.deadline ASC
      `),
      pool.query(`
        SELECT COUNT(*)::int AS count
        FROM job_reports
        WHERE status = 'Open'
      `),
    ]);

    const jobStats = jobStatsRes.rows[0];
    const eventStats = eventStatsRes.rows[0];

    const totalSourceEvents = sourcesRes.rows.reduce((sum, r) => sum + r.count, 0) || 1;
    const defaultSources = ['Search', 'Direct', 'Social', 'RSS'];
    const sourceMap = Object.fromEntries(sourcesRes.rows.map((r) => [r.source, r.count]));
    const trafficSources = defaultSources.map((src) => ({
      source: src,
      count: sourceMap[src] || 0,
      percentage: Math.round(((sourceMap[src] || 0) / totalSourceEvents) * 100),
    }));

    const viewsCount = eventStats.views_in_range;
    const clicksCount = eventStats.clicks_in_range;
    const ctr = viewsCount > 0 ? Math.round((clicksCount / viewsCount) * 100) : 0;

    return res.json({
      range,
      kpis: {
        liveJobs: jobStats.live_jobs,
        drafts: jobStats.drafts,
        closedJobs: jobStats.closed_jobs,
        viewsThisWeek: viewsCount,
        applyClicks: clicksCount,
        totalViews: jobStats.total_views,
        totalApplyClicks: jobStats.total_apply_clicks,
        ctr,
        newJobs: jobStats.new_jobs_in_range,
      },
      dailyViews: dailyRes.rows,
      topJobs: topJobsRes.rows,
      trafficSources,
      needsAttention: {
        expiringCount: expiringRes.rows.length,
        expiringJobs: expiringRes.rows,
        expiredLiveCount: expiredLiveRes.rows.length,
        expiredLiveJobs: expiredLiveRes.rows,
        draftsCount: jobStats.drafts,
        missingApplyUrlCount: missingApplyRes.rows.length,
        missingApplyJobs: missingApplyRes.rows,
        openReportsCount: openReportsRes.rows[0]?.count || 0,
      },
    });
  } catch (err) {
    console.error('Analytics error:', err);
    return res.status(500).json({ error: 'Failed to load analytics' });
  }
});

module.exports = router;
