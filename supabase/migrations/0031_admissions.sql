-- =====================================================
-- NextUp Mentor — Live application dates
-- Migration 0031. Idempotent. Adds four new tables and touches nothing else.
--
-- WHAT WRITES HERE
-- An updater re-reads each official source on a schedule and saves what it
-- finds. Nobody types a date in. A source either gives a full answer or it is
-- marked with a problem and its old rows stay, so a broken page can never wipe
-- good dates or publish bad ones.
--
-- WHY `barred` EXISTS
-- Some universities recruit for an intake but not from Bangladesh, and say so
-- only after a student has picked a programme. A deadline alone would tell that
-- student to go ahead and pay an application fee for nothing.
-- =====================================================

-- Where dates are read from: a university's portal, one page on its website, or a
-- shared source such as UCAS or Common App (university IS NULL).
CREATE TABLE IF NOT EXISTS admission_sources (
    id           TEXT PRIMARY KEY,
    kind         TEXT NOT NULL CHECK (kind IN ('portal', 'page', 'commonapp')),
    university   TEXT,
    country      TEXT NOT NULL,
    name         TEXT NOT NULL,
    address      TEXT NOT NULL,
    rules        JSONB NOT NULL DEFAULT '[]'::jsonb,
    note         TEXT,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    last_run_at  TIMESTAMPTZ,
    last_ok_at   TIMESTAMPTZ,
    problem      TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The updater asks for whichever source has waited longest.
CREATE INDEX IF NOT EXISTS idx_admission_sources_turn
    ON admission_sources (last_run_at NULLS FIRST) WHERE is_active;

CREATE TABLE IF NOT EXISTS admission_windows (
    id           TEXT PRIMARY KEY,
    source       TEXT NOT NULL REFERENCES admission_sources (id) ON DELETE CASCADE,
    university   TEXT,
    country      TEXT NOT NULL,
    programme    TEXT NOT NULL,
    level        TEXT NOT NULL CHECK (level IN ('Bachelor', 'Master', 'PhD')),
    detail       TEXT,
    intake       TEXT NOT NULL,
    opens        DATE,
    closes       DATE,
    tuition      TEXT,
    condition    TEXT,
    barred       BOOLEAN NOT NULL DEFAULT FALSE,
    url          TEXT NOT NULL,
    checked      DATE NOT NULL,
    -- An admin can take a wrong row off the site. The updater never resets this.
    is_hidden    BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_admission_windows_university ON admission_windows (university);
CREATE INDEX IF NOT EXISTS idx_admission_windows_source     ON admission_windows (source);

-- Who can apply, read by a person from the official site.
CREATE TABLE IF NOT EXISTS admission_facts (
    university    TEXT PRIMARY KEY,
    who_can_apply TEXT[] NOT NULL DEFAULT '{}',
    english       TEXT,
    fee           TEXT,
    scholarship   TEXT,
    source        TEXT NOT NULL,
    checked       DATE NOT NULL
);

-- What the updater noticed changing, newest first on the site.
CREATE TABLE IF NOT EXISTS admission_changes (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source       TEXT NOT NULL REFERENCES admission_sources (id) ON DELETE CASCADE,
    university   TEXT,
    country      TEXT NOT NULL,
    kind         TEXT NOT NULL CHECK (kind IN ('new', 'opens', 'closes', 'removed')),
    programmes   INTEGER NOT NULL DEFAULT 1,
    programme    TEXT,
    intake       TEXT NOT NULL,
    before       DATE,
    after        DATE,
    seen         DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX IF NOT EXISTS idx_admission_changes_seen ON admission_changes (seen DESC, id DESC);

-- ---------------------------------------------------------------------------
-- Everyone can read. Only an admin can edit sources and facts or hide a row.
-- Only the updater, which runs with the service role, writes windows.
-- ---------------------------------------------------------------------------
ALTER TABLE admission_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_facts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_changes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admission sources read"         ON admission_sources;
DROP POLICY IF EXISTS "admission sources admin write"  ON admission_sources;
DROP POLICY IF EXISTS "admission sources service"      ON admission_sources;
CREATE POLICY "admission sources read" ON admission_sources
    FOR SELECT TO anon, authenticated USING (is_active OR is_admin());
CREATE POLICY "admission sources admin write" ON admission_sources
    FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admission sources service" ON admission_sources
    FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admission windows read"         ON admission_windows;
DROP POLICY IF EXISTS "admission windows admin hide"   ON admission_windows;
DROP POLICY IF EXISTS "admission windows service"      ON admission_windows;
CREATE POLICY "admission windows read" ON admission_windows
    FOR SELECT TO anon, authenticated USING (NOT is_hidden OR is_admin());
CREATE POLICY "admission windows admin hide" ON admission_windows
    FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admission windows service" ON admission_windows
    FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admission facts read"           ON admission_facts;
DROP POLICY IF EXISTS "admission facts admin write"    ON admission_facts;
DROP POLICY IF EXISTS "admission facts service"        ON admission_facts;
CREATE POLICY "admission facts read" ON admission_facts
    FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admission facts admin write" ON admission_facts
    FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admission facts service" ON admission_facts
    FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admission changes read"         ON admission_changes;
DROP POLICY IF EXISTS "admission changes service"      ON admission_changes;
CREATE POLICY "admission changes read" ON admission_changes
    FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admission changes service" ON admission_changes
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ---------------------------------------------------------------------------
-- The first sources and entry rules, so the updater has work to do from day one.
-- Admins add more on the "University dates" screen. Re-running never overwrites
-- what they have changed.
-- ---------------------------------------------------------------------------
INSERT INTO admission_sources (id, kind, university, country, name, address, rules, note) VALUES
  ('commonapp', 'commonapp', NULL, 'United States', 'Common App', 'https://content.commonapp.org/Files/ReqGrid.pdf', '[]'::jsonb, 'Some colleges want international applications earlier, so check its own page too.'),
  ('apply.stipendiumhungaricum.hu', 'portal', NULL, 'Hungary', 'Stipendium Hungaricum', 'apply.stipendiumhungaricum.hu', '[]'::jsonb, 'Through Stipendium Hungaricum, the Hungarian government''s scholarship. You also have to apply to the Secondary and Higher Education Division of Bangladesh''s Ministry of Education.'),
  ('estonia.dreamapply.com', 'portal', NULL, 'Estonia', 'Study in Estonia', 'estonia.dreamapply.com', '[]'::jsonb, NULL),
  ('ucas', 'page', NULL, 'United Kingdom', 'UCAS', 'https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications', '[{"programme":"Bachelor''s degrees through UCAS","level":"Bachelor","season":"Autumn","entry":"{year} entry application deadlines","opens":"{date} Completed applications can be submitted to UCAS","closes":"Submit your UCAS application by {date} to guarantee equal consideration","condition":"Apply by this date and the university must consider you equally. Later applications may still be read if places remain. Most medicine, dentistry and veterinary courses close earlier, in October."}]'::jsonb, NULL),
  ('university-admissions-sweden', 'page', NULL, 'Sweden', 'University Admissions', 'https://www.universityadmissions.se/en/key-dates-and-deadlines/autumn-semester-dates/', '[{"programme":"Bachelor''s degrees through University Admissions","level":"Bachelor","season":"Autumn","opens":"{date} Application round opens","closes":"{date} Application deadline + last day to rank","condition":"This is the first admission round, the one meant for international students. A second round opens in March, but it usually leaves too little time to get a residence permit."},{"programme":"Master''s degrees through University Admissions","level":"Master","season":"Autumn","opens":"{date} Application round opens","closes":"{date} Application deadline + last day to rank","condition":"This is the first admission round, the one meant for international students. A second round opens in March, but it usually leaves too little time to get a residence permit."}]'::jsonb, NULL),
  ('study-in-finland', 'page', NULL, 'Finland', 'Studyinfo', 'https://www.studyinfinland.fi/news-events/joint-application-autumn-2026', '[{"programme":"Bachelor''s degrees through the joint application","level":"Bachelor","season":"Autumn","opens":null,"closes":"studies starting in August/September {year} will be arranged {range} at Studyinfo.fi","condition":"One application covers several universities. Some programmes run their own round outside it, so check yours on Studyinfo.fi."},{"programme":"Master''s degrees through the joint application","level":"Master","season":"Autumn","opens":null,"closes":"studies starting in August/September {year} will be arranged {range} at Studyinfo.fi","condition":"One application covers several universities. Some programmes run their own round outside it, so check yours on Studyinfo.fi."}]'::jsonb, NULL),
  ('ucas:ox.ac.uk', 'page', 'university-of-oxford', 'United Kingdom', 'University of Oxford', 'https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications', '[{"programme":"Bachelor''s degrees through UCAS","level":"Bachelor","season":"Autumn","entry":"{year} entry application deadlines","opens":"{date} Completed applications can be submitted to UCAS","closes":"{date} (18:00 UK time) Equal consideration date for applications to the universities of Oxford and Cambridge","condition":"Oxford and Cambridge close three months before other UK universities."}]'::jsonb, NULL),
  ('ucas:cam.ac.uk', 'page', 'university-of-cambridge', 'United Kingdom', 'University of Cambridge', 'https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications', '[{"programme":"Bachelor''s degrees through UCAS","level":"Bachelor","season":"Autumn","entry":"{year} entry application deadlines","opens":"{date} Completed applications can be submitted to UCAS","closes":"{date} (18:00 UK time) Equal consideration date for applications to the universities of Oxford and Cambridge","condition":"Oxford and Cambridge close three months before other UK universities."}]'::jsonb, NULL),
  ('unideb.hu', 'page', 'university-of-debrecen', 'Hungary', 'University of Debrecen', 'https://edu.unideb.hu/p/application-and-admission', '[{"programme":"All English-taught Bachelor''s programmes","level":"Bachelor","season":"Autumn","opens":null,"closes":"for September {year} intake (all programs): {date}"},{"programme":"All English-taught Master''s programmes","level":"Master","season":"Autumn","opens":null,"closes":"for September {year} intake (all programs): {date}"}]'::jsonb, NULL),
  ('ku.dk', 'page', 'university-of-copenhagen', 'Denmark', 'University of Copenhagen', 'https://www.ku.dk/studies/masters/application-and-admission', '[{"programme":"All English-taught Master''s programmes","level":"Master","season":"Autumn","opens":"Study start in September ... The application portal opens on {date}","closes":"Study start in September {date} at 23:59","condition":"This is the deadline for applicants from outside the EU, the EEA and Switzerland."}]'::jsonb, NULL),
  ('sdu.dk', 'page', 'university-of-southern-denmark-sdu', 'Denmark', 'University of Southern Denmark (SDU)', 'https://www.sdu.dk/en/uddannelse/kandidat/kandidat-erhvervskandidat', '[{"programme":"All English-taught Master''s programmes","level":"Master","season":"Autumn","opens":"Study start in September the application portal opens on {date}","closes":"application deadline for fee-paying applicants: {date}","condition":"This is the deadline for fee-paying applicants, which includes students from Bangladesh."}]'::jsonb, NULL),
  ('uni-hannover.de', 'page', 'leibniz-university-hannover', 'Germany', 'Leibniz University Hannover', 'https://www.uni-hannover.de/en/studium/vor-dem-studium/bewerbung-zulassung/voraussetzungen-zum-studium/bewerbungszeiten', '[{"programme":"Master''s programmes with an early deadline for non-EU applicants","level":"Master","season":"Autumn","opens":"Early application deadlines {date} to","closes":"Early application deadlines ... to {date} of the year","condition":"Other Master''s programmes take non-EU applications until 15 July. Check which group yours is in."}]'::jsonb, NULL),
  ('helsinki.fi', 'page', 'university-of-helsinki', 'Finland', 'University of Helsinki', 'https://www.helsinki.fi/en/admissions-and-education/apply-bachelors-and-masters-programmes/apply-international-masters-programmes', '[{"programme":"International Master''s programmes","level":"Master","season":"Autumn","opens":null,"closes":"The application period for studies starting in autumn {year} is from {range}"}]'::jsonb, NULL),
  ('rwth-aachen.de', 'page', 'rwth-aachen-university', 'Germany', 'RWTH Aachen University', 'https://www.academy.rwth-aachen.de/en/programs/masters-degree-programs/your-way-to-us', '[{"programme":"English-taught Master''s at RWTH International Academy","level":"Master","season":"Autumn","opens":"Non-EU applicants: {date} to","closes":"Non-EU applicants: ... to {date} (","condition":"These are the Academy''s fee-paying programmes. RWTH''s other Master''s programmes have their own deadlines."}]'::jsonb, NULL),
  ('agh.edu.pl', 'page', 'agh-university-of-krakow', 'Poland', 'AGH University of Krakow', 'https://www.international.agh.edu.pl/en/studies/recruitment/deadlines-master-studies', '[{"programme":"Master''s programmes starting in the summer semester","level":"Master","season":"Spring","opens":"e-Rekrutacja system 1 from {date} till","closes":"e-Rekrutacja system 1 from ... till {date}","condition":"Only some Master''s programmes recruit in winter. The calendar for autumn 2027 comes out in May 2027."}]'::jsonb, NULL),
  ('apply.unipd.it', 'portal', 'university-of-padua', 'Italy', 'University of Padua', 'apply.unipd.it', '[]'::jsonb, NULL),
  ('apply.unipr.it', 'portal', 'university-of-parma', 'Italy', 'University of Parma', 'apply.unipr.it', '[]'::jsonb, NULL),
  ('apply.unibg.it', 'portal', 'university-of-bergamo', 'Italy', 'University of Bergamo', 'apply.unibg.it', '[]'::jsonb, NULL),
  ('apply.unimc.it', 'portal', 'university-of-macerata', 'Italy', 'University of Macerata', 'apply.unimc.it', '[]'::jsonb, NULL),
  ('apply.iulm.it', 'portal', 'iulm-university', 'Italy', 'IULM University', 'apply.iulm.it', '[]'::jsonb, NULL),
  ('apply.unipv.eu', 'portal', 'university-of-pavia', 'Italy', 'University of Pavia', 'apply.unipv.eu', '[]'::jsonb, NULL),
  ('apply.elte.hu', 'portal', 'eotvos-lorand-university-elte', 'Hungary', 'Eötvös Loránd University (ELTE)', 'apply.elte.hu', '[]'::jsonb, NULL),
  ('apply.u-szeged.hu', 'portal', 'university-of-szeged', 'Hungary', 'University of Szeged', 'apply.u-szeged.hu', '[]'::jsonb, NULL),
  ('apply.pte.hu', 'portal', 'university-of-pecs', 'Hungary', 'University of Pécs', 'apply.pte.hu', '[]'::jsonb, NULL),
  ('apply.uni-miskolc.hu', 'portal', 'university-of-miskolc', 'Hungary', 'University of Miskolc', 'apply.uni-miskolc.hu', '[]'::jsonb, NULL),
  ('apply.sze.hu', 'portal', 'sechenyi-istvan-university', 'Hungary', 'Séchenyi István University', 'apply.sze.hu', '[]'::jsonb, NULL),
  ('apply.ppke.hu', 'portal', 'pazmany-peter-catholic-university', 'Hungary', 'Pázmány Péter Catholic University', 'apply.ppke.hu', '[]'::jsonb, NULL),
  ('apply.uni-bge.hu', 'portal', 'budapest-business-school', 'Hungary', 'Budapest Business School', 'apply.uni-bge.hu', '[]'::jsonb, NULL),
  ('pannonia.dreamapply.com', 'portal', 'university-of-pannonia', 'Hungary', 'University of Pannonia', 'pannonia.dreamapply.com', '[]'::jsonb, NULL),
  ('apply.ktu.edu', 'portal', 'kaunas-university-of-technology-ktu', 'Lithuania', 'Kaunas University of Technology (KTU)', 'apply.ktu.edu', '[]'::jsonb, NULL),
  ('apply.vu.lt', 'portal', 'vilnius-university', 'Lithuania', 'Vilnius University', 'apply.vu.lt', '[]'::jsonb, NULL),
  ('apply.vilniustech.lt', 'portal', 'vilnius-gediminas-technical-university-vilnius-tech', 'Lithuania', 'Vilnius Gediminas Technical University (VILNIUS TECH)', 'apply.vilniustech.lt', '[]'::jsonb, NULL),
  ('vytautasmagnus.dreamapply.com', 'portal', 'vytautas-magnus-university-vmu', 'Lithuania', 'Vytautas Magnus University (VMU)', 'vytautasmagnus.dreamapply.com', '[]'::jsonb, NULL),
  ('apply.mruni.eu', 'portal', 'mykolas-romeris-university-mru', 'Lithuania', 'Mykolas Romeris University (MRU)', 'apply.mruni.eu', '[]'::jsonb, NULL),
  ('apply.ku.lt', 'portal', 'klaipeda-university', 'Lithuania', 'Klaipėda University', 'apply.ku.lt', '[]'::jsonb, NULL),
  ('apply.vda.lt', 'portal', 'vilnius-academy-of-arts-vaa', 'Lithuania', 'Vilnius Academy of Arts (VAA)', 'apply.vda.lt', '[]'::jsonb, NULL),
  ('apply.ebs.edu', 'portal', 'ebs-universitat', 'Germany', 'EBS Universität', 'apply.ebs.edu', '[]'::jsonb, NULL),
  ('koc.dreamapply.com', 'portal', 'koc-university', 'Türkiye', 'Koç University', 'koc.dreamapply.com', '[]'::jsonb, NULL),
  ('apply.unidu.hr', 'portal', 'university-of-dubrovnik', 'Croatia', 'University of Dubrovnik', 'apply.unidu.hr', '[]'::jsonb, NULL),
  ('apply.sisekaitse.ee', 'portal', 'estonian-academy-of-security-sciences', 'Estonia', 'Estonian Academy of Security Sciences', 'apply.sisekaitse.ee', '[]'::jsonb, NULL),
  ('admissions.ashesi.edu.gh', 'portal', 'ashesi-university', 'Ghana', 'Ashesi University', 'admissions.ashesi.edu.gh', '[]'::jsonb, NULL),
  ('admissions.act.edu', 'portal', 'american-college-of-thessaloniki', 'Greece', 'American College of Thessaloniki', 'admissions.act.edu', '[]'::jsonb, NULL),
  ('apply.llu.lv', 'portal', 'latvia-university-of-life-sciences-and-technologies', 'Latvia', 'Latvia University of Life Sciences and Technologies', 'apply.llu.lv', '[]'::jsonb, NULL),
  ('apply.rtu.lv', 'portal', 'riga-technical-university', 'Latvia', 'Riga Technical University', 'apply.rtu.lv', '[]'::jsonb, NULL),
  ('apply.lu.lv', 'portal', 'university-of-latvia', 'Latvia', 'University of Latvia', 'apply.lu.lv', '[]'::jsonb, NULL),
  ('apply.venta.lv', 'portal', 'ventspils-university-of-applied-sciences', 'Latvia', 'Ventspils University of Applied Sciences', 'apply.venta.lv', '[]'::jsonb, NULL),
  ('apply.sbs.edu', 'portal', 'swiss-business-school-zurich-sbs', 'Switzerland', 'Swiss Business School Zurich (SBS)', 'apply.sbs.edu', '[]'::jsonb, NULL),
  ('apply.howest.be', 'portal', 'howest-university-of-applied-sciences', 'Belgium', 'Howest University of Applied Sciences', 'apply.howest.be', '[]'::jsonb, NULL),
  ('apply.upt.ro', 'portal', 'polytechnic-university-of-timisoara', 'Romania', 'Polytechnic University of Timisoara', 'apply.upt.ro', '[]'::jsonb, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO admission_facts (university, who_can_apply, english, fee, scholarship, source, checked) VALUES
  ('vytautas-magnus-university-vmu', ARRAY['You need at least 60% in your HSC, Bachelor''s or Master''s marks.', 'If you finished school or university in Bangladesh, you must take the Online Mathematics Placement Test (OMPT) and send its certificate with your application. Applications without it are not considered.', 'Applicants are invited to a motivation interview.'], 'B2 level, for example IELTS 5.5 to 6.5 or Duolingo 100 to 125', '€150, not refunded. It covers two programmes.', NULL, 'https://www.vdu.lt/en/studies/degree-studies/', '2026-12-26'),
  ('university-of-debrecen', ARRAY['For a Bachelor''s or foundation programme, applicants from Bangladesh can have a study gap of 2 years at most.', 'For a Master''s, applicants from Bangladesh can have a study gap of 4 years at most.', 'Final-year students can apply with transcripts and an expected graduation certificate.'], 'A B2 certificate from a supervised exam, or proof that your school or degree was taught in English', 'USD 150, not refunded', NULL, 'https://edu.unideb.hu/p/application-and-admission', '2026-12-26'),
  ('university-of-padua', ARRAY['For a Bachelor''s or a five or six-year Master''s, you need a school diploma earned after at least 12 years of schooling.'], NULL, NULL, NULL, 'https://www.unipd.it/en/how-apply', '2026-12-26')
ON CONFLICT (university) DO NOTHING;
