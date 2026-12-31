const bcrypt = require('bcryptjs');
const { createPool } = require('./pool');

// Use direct unpooled connection for schema migrations when configured (Neon best practice)
const migrationPool = createPool(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL, {
  max: 4,
  statementTimeoutMs: 30000,
  queryTimeoutMs: 30000,
});

async function initDatabase() {
  const client = await migrationPool.connect();

  try {
    await client.query('BEGIN');

    // 1. Admins / Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('Owner', 'Editor')) DEFAULT 'Editor',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 2. Companies table
    await client.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        website TEXT NOT NULL DEFAULT '',
        logo_url TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 3. Jobs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS jobs (
        id SERIAL PRIMARY KEY,
        company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'Engineering',
        work_mode TEXT NOT NULL CHECK (work_mode IN ('Remote', 'Hybrid', 'On-site')) DEFAULT 'Remote',
        job_type TEXT NOT NULL CHECK (job_type IN ('Full-time', 'Part-time', 'Internship', 'Contract')) DEFAULT 'Full-time',
        experience_level TEXT NOT NULL CHECK (experience_level IN ('Fresher', '1-3 yrs', '3-6 yrs', '6+ yrs')) DEFAULT '1-3 yrs',
        location TEXT NOT NULL DEFAULT 'Remote',
        openings INTEGER NOT NULL DEFAULT 1,
        salary_min INTEGER NOT NULL DEFAULT 0,
        salary_max INTEGER NOT NULL DEFAULT 0,
        salary_display TEXT NOT NULL DEFAULT '',
        skills JSONB NOT NULL DEFAULT '[]'::jsonb,
        education TEXT NOT NULL DEFAULT 'Any Graduate',
        description TEXT NOT NULL DEFAULT '',
        responsibilities TEXT NOT NULL DEFAULT '',
        requirements TEXT NOT NULL DEFAULT '',
        benefits TEXT NOT NULL DEFAULT '',
        apply_url TEXT NOT NULL DEFAULT '',
        image_url TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL CHECK (status IN ('Live', 'Draft', 'Closed')) DEFAULT 'Draft',
        deadline DATE,
        views_count INTEGER NOT NULL DEFAULT 0,
        apply_clicks INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Ensure skills, education, image_url & trust/editorial columns exist if table pre-existed
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]'::jsonb;`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS education TEXT NOT NULL DEFAULT 'Any Graduate';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS banner_template TEXT NOT NULL DEFAULT 'split-indigo';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS banner_color TEXT NOT NULL DEFAULT '#4F46E5';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS banner_custom BOOLEAN NOT NULL DEFAULT false;`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS eligibility TEXT NOT NULL DEFAULT '';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS application_process TEXT NOT NULL DEFAULT '';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS source_name TEXT NOT NULL DEFAULT '';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS is_third_party BOOLEAN NOT NULL DEFAULT false;`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS editorial_guidance TEXT NOT NULL DEFAULT '';`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_verified BOOLEAN NOT NULL DEFAULT false;`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ;`);
    await client.query(`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS verified_by TEXT NOT NULL DEFAULT '';`);

    // 7. Job reports table (suspicious/fake job moderation queue)
    await client.query(`
      CREATE TABLE IF NOT EXISTS job_reports (
        id SERIAL PRIMARY KEY,
        job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
        job_ref TEXT NOT NULL DEFAULT '',
        reason TEXT NOT NULL,
        details TEXT NOT NULL DEFAULT '',
        reporter_email TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL CHECK (status IN ('Open', 'Reviewed', 'Resolved', 'Dismissed')) DEFAULT 'Open',
        admin_notes TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 4. Job analytics events table
    await client.query(`
      CREATE TABLE IF NOT EXISTS job_analytics_events (
        id SERIAL PRIMARY KEY,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        event_type TEXT NOT NULL CHECK (event_type IN ('view', 'apply_click')),
        source TEXT NOT NULL CHECK (source IN ('Search', 'Direct', 'Social', 'RSS')) DEFAULT 'Direct',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 5. Site settings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        id INTEGER PRIMARY KEY DEFAULT 1,
        site_name TEXT NOT NULL DEFAULT 'Launchdesk',
        tagline TEXT NOT NULL DEFAULT 'Every opening, one desk.',
        logo_url TEXT NOT NULL DEFAULT '',
        categories JSONB NOT NULL DEFAULT '["Engineering", "Design", "Marketing", "Sales", "Data"]'::jsonb,
        notify_on_expiry BOOLEAN NOT NULL DEFAULT true,
        meta_description TEXT NOT NULL DEFAULT 'Every opening, one desk. Find it, track it, land it. Curated jobs with zero sign-up required.',
        rss_path TEXT NOT NULL DEFAULT '/jobs.rss'
      );
    `);

    // 6. Saved searches / job alerts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS saved_searches (
        id SERIAL PRIMARY KEY,
        email TEXT NOT NULL,
        query TEXT NOT NULL DEFAULT '',
        filters JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Helpful indexes for filtering, duplicate checks, reporting & analytics
    await client.query(`CREATE INDEX IF NOT EXISTS idx_jobs_status_created ON jobs (status, created_at DESC);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs (category);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_jobs_work_mode ON jobs (work_mode);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_jobs_job_type ON jobs (job_type);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs (company_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_jobs_title_company ON jobs (LOWER(TRIM(title)), company_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_analytics_created ON job_analytics_events (created_at DESC, event_type);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_job_reports_status ON job_reports (status, created_at DESC);`);

    // Seed Admins only when admins table is empty (or using explicitly provided init env vars)
    const { rows: existingAdmins } = await client.query('SELECT COUNT(*)::int AS count FROM admins');
    if (existingAdmins[0].count === 0) {
      const ownerPass = process.env.ADMIN_INIT_PASSWORD || (process.env.NODE_ENV !== 'production' ? 'Admin@123' : '');
      const editorPass = process.env.EDITOR_INIT_PASSWORD || (process.env.NODE_ENV !== 'production' ? 'Editor@123' : '');
      if (!ownerPass || !editorPass) {
        throw new Error('ADMIN_INIT_PASSWORD and EDITOR_INIT_PASSWORD are required to seed admins in production');
      }
      const ownerEmail = String(process.env.ADMIN_INIT_EMAIL || 'admin@company.com').trim().toLowerCase();
      const editorEmail = String(process.env.EDITOR_INIT_EMAIL || 'editor@company.com').trim().toLowerCase();
      const ownerHash = await bcrypt.hash(ownerPass, 12);
      const editorHash = await bcrypt.hash(editorPass, 12);

      await client.query(
        `INSERT INTO admins (email, password_hash, role)
         VALUES ($1, $2, 'Owner'), ($3, $4, 'Editor')
         ON CONFLICT (email) DO NOTHING`,
        [ownerEmail, ownerHash, editorEmail, editorHash]
      );
    }

    // Seed Site Settings
    await client.query(
      `INSERT INTO site_settings (id, site_name, tagline, logo_url, categories, notify_on_expiry, meta_description, rss_path)
       VALUES (1, 'Launchdesk', 'Every opening, one desk.', '', '["Engineering", "Design", "Marketing", "Sales", "Data"]'::jsonb, true, 'Every opening, one desk. Find it, track it, land it.', '/jobs.rss')
       ON CONFLICT (id) DO NOTHING`
    );

    // Seed Companies
    const seedCompanies = [
      { name: 'Acme Labs', website: 'https://acmelabs.com', location: 'Bengaluru, IN' },
      { name: 'Northwind', website: 'https://northwind.com', location: 'Remote' },
      { name: 'Globex', website: 'https://globex.com', location: 'Pune, IN' },
      { name: 'Initech', website: 'https://initech.com', location: 'Hyderabad, IN' },
      { name: 'Umbrella', website: 'https://umbrella.com', location: 'Mumbai, IN' },
      { name: 'Hooli', website: 'https://hooli.com', location: 'Bengaluru, IN' },
    ];

    const companyIds = {};
    for (const c of seedCompanies) {
      const existing = await client.query('SELECT id FROM companies WHERE name = $1', [c.name]);
      if (existing.rows.length > 0) {
        companyIds[c.name] = existing.rows[0].id;
      } else {
        const inserted = await client.query(
          `INSERT INTO companies (name, website, logo_url, location)
           VALUES ($1, $2, '', $3)
           RETURNING id`,
          [c.name, c.website, c.location]
        );
        companyIds[c.name] = inserted.rows[0].id;
      }
    }

    // Seed Jobs only if jobs table is empty
    const { rows: jobCountRows } = await client.query('SELECT COUNT(*)::int AS count FROM jobs');
    if (jobCountRows[0].count === 0) {
      const now = new Date();
      const daysAgo = (d) => new Date(now.getTime() - d * 86400000);
      const daysAhead = (d) => new Date(now.getTime() + d * 86400000).toISOString().slice(0, 10);

      const seedJobs = [
        {
          company: 'Acme Labs',
          title: 'Senior Frontend Engineer',
          category: 'Engineering',
          work_mode: 'Hybrid',
          job_type: 'Full-time',
          experience_level: '3-6 yrs',
          location: 'Bengaluru, IN',
          openings: 2,
          salary_min: 2800000,
          salary_max: 4000000,
          salary_display: '₹28–40L',
          skills: ['React', 'TypeScript', 'Design systems'],
          education: 'B.E / B.Tech',
          description:
            'Build the interfaces used by millions of teams every day. You will partner closely with product design and platform teams to evolve Acme Labs’ design system and high-throughput web apps.',
          responsibilities:
            'Architect and ship accessible React & TypeScript modules across core product surfaces.\nLead UI architecture reviews, performance profiling (Core Web Vitals), and design system governance.\nMentor frontend engineers and establish testing & release best practices.',
          requirements:
            '5+ years of production frontend engineering experience with React and TypeScript.\nDeep expertise in design systems, state management, and modern CSS architecture.\nExperience optimizing bundle sizes, rendering latency, and WCAG AA accessibility.',
          benefits: 'Health insurance, Flexible WFH, ESOPs, Learning budget',
          apply_url: 'https://acmelabs.com/careers/senior-frontend-engineer',
          status: 'Live',
          deadline: daysAhead(29),
          views_count: 1204,
          apply_clicks: 164,
          created_at: daysAgo(2),
        },
        {
          company: 'Northwind',
          title: 'Product Designer',
          category: 'Design',
          work_mode: 'Remote',
          job_type: 'Full-time',
          experience_level: '1-3 yrs',
          location: 'Remote',
          openings: 1,
          salary_min: 1800000,
          salary_max: 2600000,
          salary_display: '₹18–26L',
          skills: ['Figma', 'Design systems', 'Prototyping'],
          education: 'B.Des / Any Graduate',
          description:
            'Shape end-to-end workflows for Northwind’s B2B logistics suite. Take problems from user research and low-fidelity exploration through polished Figma prototypes and shipped UI.',
          responsibilities:
            'Own product discovery, user flows, wireframes, and high-fidelity UI in Figma.\nMaintain and expand Northwind’s component library alongside frontend engineers.\nRun regular usability tests and synthesize customer feedback into roadmap priorities.',
          requirements:
            '2+ years designing SaaS or complex web applications.\nFluency in Figma auto-layout, variables, and interactive prototyping.\nStrong systems thinking and clear written communication for async remote collaboration.',
          benefits: '100% Remote, Home office stipend, Health & wellness cover, Annual retreat',
          apply_url: 'https://northwind.com/careers/product-designer',
          status: 'Live',
          deadline: daysAhead(19),
          views_count: 860,
          apply_clicks: 112,
          created_at: daysAgo(2),
        },
        {
          company: 'Globex',
          title: 'Data Analyst Intern',
          category: 'Data',
          work_mode: 'On-site',
          job_type: 'Internship',
          experience_level: 'Fresher',
          location: 'Pune, IN',
          openings: 3,
          salary_min: 360000,
          salary_max: 360000,
          salary_display: '₹30k/mo',
          skills: ['SQL', 'Python', 'Looker'],
          education: 'B.Tech / B.Sc / M.Sc',
          description:
            'Join Globex’s analytics team for a 6-month hands-on internship transforming raw product telemetry into actionable dashboards and experiment readouts.',
          responsibilities:
            'Write clean SQL queries to model funnel conversion and retention cohorts.\nBuild self-serve dashboards and weekly operational metrics packs.\nPartner with product managers to validate A/B experiment data quality.',
          requirements:
            'Strong foundation in SQL joins, window functions, and aggregations.\nFamiliarity with Python (pandas) or spreadsheet modeling.\nFinal-year student or recent graduate available on-site in Pune.',
          benefits: 'Mentorship, Pre-placement offer path, Catered lunch, Commute allowance',
          apply_url: 'https://globex.com/careers/data-analyst-intern',
          status: 'Draft',
          deadline: daysAhead(11),
          views_count: 0,
          apply_clicks: 0,
          created_at: daysAgo(3),
        },
        {
          company: 'Initech',
          title: 'DevOps Engineer',
          category: 'Engineering',
          work_mode: 'Hybrid',
          job_type: 'Full-time',
          experience_level: '3-6 yrs',
          location: 'Hyderabad, IN',
          openings: 2,
          salary_min: 2400000,
          salary_max: 3200000,
          salary_display: '₹24–32L',
          skills: ['AWS', 'Kubernetes', 'Terraform'],
          education: 'B.E / B.Tech',
          description:
            'Scale Initech’s multi-region cloud infrastructure on AWS with rock-solid CI/CD automation, observability, and zero-downtime deployment pipelines.',
          responsibilities:
            'Manage EKS clusters, Terraform modules, and multi-account AWS security posture.\nImprove deployment velocity, incident response runbooks, and SLO monitoring.\nPartner with backend teams on database reliability and cost optimization.',
          requirements:
            '3+ years in DevOps, SRE, or Cloud Infrastructure roles.\nHands-on experience with AWS, Kubernetes, Terraform, and GitHub Actions.\nStrong Linux networking and observability (Prometheus/Grafana) fundamentals.',
          benefits: 'Health cover, Hybrid stipend, On-call compensation, Certification reimbursement',
          apply_url: 'https://initech.com/careers/devops-engineer',
          status: 'Live',
          deadline: daysAhead(14),
          views_count: 512,
          apply_clicks: 68,
          created_at: daysAgo(4),
        },
        {
          company: 'Umbrella',
          title: 'QA Lead',
          category: 'Engineering',
          work_mode: 'Hybrid',
          job_type: 'Full-time',
          experience_level: '6+ yrs',
          location: 'Mumbai, IN',
          openings: 1,
          salary_min: 2200000,
          salary_max: 3000000,
          salary_display: '₹22–30L',
          skills: ['Playwright', 'CI/CD', 'API Testing'],
          education: 'B.E / B.Tech / MCA',
          description:
            'Lead quality engineering across Umbrella’s web and API platforms, building reliable automated test suites and release sign-off gates.',
          responsibilities:
            'Own E2E test automation architecture using Playwright and contract tests.\nLead a team of 4 QA engineers and drive shift-left quality metrics.\nCoordinate release readiness and regression triage with engineering leads.',
          requirements:
            '6+ years in software quality engineering with 2+ years in a lead capacity.\nExpertise in Playwright/Cypress, REST API testing, and CI pipeline integration.',
          benefits: 'Health insurance, ESOPs, Flexible hours',
          apply_url: 'https://umbrella.com/careers/qa-lead',
          status: 'Closed',
          deadline: daysAgo(10).toISOString().slice(0, 10),
          views_count: 390,
          apply_clicks: 42,
          created_at: daysAgo(15),
        },
        {
          company: 'Hooli',
          title: 'Growth Marketing Manager',
          category: 'Marketing',
          work_mode: 'Remote',
          job_type: 'Full-time',
          experience_level: '3-6 yrs',
          location: 'Remote',
          openings: 1,
          salary_min: 1600000,
          salary_max: 2400000,
          salary_display: '₹16–24L',
          skills: ['SEO', 'Lifecycle', 'Analytics'],
          education: 'Any Graduate / MBA',
          description:
            'Drive organic and lifecycle acquisition channels for Hooli’s developer platform, turning high-intent search and community traffic into activated teams.',
          responsibilities:
            'Own technical SEO, content distribution, and onboarding email sequences.\nRun rapid growth experiments across landing pages and conversion funnels.\nReport weekly CAC, LTV, and pipeline attribution to leadership.',
          requirements:
            '3+ years in B2B SaaS growth or performance marketing.\nHands-on experience with GA4, CRM automation, and SQL/spreadsheet analysis.',
          benefits: 'Remote-first, Performance bonus, Wellness allowance',
          apply_url: 'https://hooli.com/careers/growth-marketing',
          status: 'Live',
          deadline: daysAhead(2),
          views_count: 428,
          apply_clicks: 54,
          created_at: daysAgo(5),
        },
        {
          company: 'Acme Labs',
          title: 'Enterprise Account Executive',
          category: 'Sales',
          work_mode: 'Hybrid',
          job_type: 'Full-time',
          experience_level: '3-6 yrs',
          location: 'Bengaluru, IN',
          openings: 2,
          salary_min: 2000000,
          salary_max: 3500000,
          salary_display: '₹20–35L',
          skills: ['B2B SaaS', 'Enterprise Sales', 'CRM'],
          education: 'Any Graduate',
          description:
            'Partner with engineering and procurement leaders across India & APAC to bring Acme Labs into high-growth enterprise organizations.',
          responsibilities:
            'Manage full-cycle enterprise deals from discovery to security review and close.\nBuild strategic account plans alongside Solutions Engineering.\nMaintain accurate pipeline forecasts and customer handoffs.',
          requirements:
            '4+ years closing mid-market or enterprise B2B SaaS contracts.\nStrong consultative selling skills and track record of exceeding quota.',
          benefits: 'Uncapped commission, Health cover, Travel allowance',
          apply_url: 'https://acmelabs.com/careers/enterprise-ae',
          status: 'Live',
          deadline: daysAhead(1),
          views_count: 318,
          apply_clicks: 39,
          created_at: daysAgo(6),
        },
      ];

      const insertedJobIds = [];
      for (const j of seedJobs) {
        const res = await client.query(
          `INSERT INTO jobs (
            company_id, title, category, work_mode, job_type, experience_level,
            location, openings, salary_min, salary_max, salary_display, skills,
            education, description, responsibilities, requirements, benefits,
            apply_url, status, deadline, views_count, apply_clicks, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11, $12::jsonb,
            $13, $14, $15, $16, $17,
            $18, $19, $20, $21, $22, $23, $23
          ) RETURNING id`,
          [
            companyIds[j.company],
            j.title,
            j.category,
            j.work_mode,
            j.job_type,
            j.experience_level,
            j.location,
            j.openings,
            j.salary_min,
            j.salary_max,
            j.salary_display,
            JSON.stringify(j.skills),
            j.education,
            j.description,
            j.responsibilities,
            j.requirements,
            j.benefits,
            j.apply_url,
            j.status,
            j.deadline,
            j.views_count,
            j.apply_clicks,
            j.created_at,
          ]
        );
        insertedJobIds.push({ id: res.rows[0].id, title: j.title, status: j.status });
      }

      // Seed 7 days of analytics events so charts & traffic breakdown have rich real data
      const liveIds = insertedJobIds.filter((x) => x.status === 'Live').map((x) => x.id);
      const dailyCounts = [
        { daysAgo: 6, views: 42, clicks: 6 },
        { daysAgo: 5, views: 58, clicks: 8 },
        { daysAgo: 4, views: 50, clicks: 7 },
        { daysAgo: 3, views: 74, clicks: 11 },
        { daysAgo: 2, views: 66, clicks: 9 },
        { daysAgo: 1, views: 34, clicks: 4 },
        { daysAgo: 0, views: 48, clicks: 7 },
      ];
      const sources = ['Search', 'Search', 'Search', 'Direct', 'Direct', 'Social', 'RSS'];

      const values = [];
      const params = [];
      let idx = 1;
      for (const day of dailyCounts) {
        const ts = new Date(now.getTime() - day.daysAgo * 86400000);
        for (let v = 0; v < day.views; v++) {
          const jobId = liveIds[(v + day.daysAgo) % liveIds.length];
          const src = sources[(v + day.daysAgo) % sources.length];
          values.push(`($${idx++}, 'view', $${idx++}, $${idx++})`);
          params.push(jobId, src, ts);
        }
        for (let c = 0; c < day.clicks; c++) {
          const jobId = liveIds[(c + day.daysAgo) % liveIds.length];
          const src = sources[(c + day.daysAgo) % sources.length];
          values.push(`($${idx++}, 'apply_click', $${idx++}, $${idx++})`);
          params.push(jobId, src, ts);
        }
      }
      if (values.length > 0) {
        await client.query(
          `INSERT INTO job_analytics_events (job_id, event_type, source, created_at) VALUES ${values.join(', ')}`,
          params
        );
      }
    }

    await client.query('COMMIT');
    console.log('Launchdesk database initialized and seeded successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Database initialization failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  initDatabase()
    .then(() => migrationPool.end())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      migrationPool.end().finally(() => process.exit(1));
    });
}

module.exports = { initDatabase };
