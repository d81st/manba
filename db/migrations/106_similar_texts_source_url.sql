-- 106: the repository of the site is closed (docs/PLAN.md, 06.12.2026), so
-- the source of the similar texts of the hadith collections no longer links
-- to its folder there. The pairs are computed from the OpenITI texts; the
-- source now names that corpus.
UPDATE sources SET url = 'https://github.com/OpenITI'
WHERE id = 'manba.similar-texts' AND url LIKE 'https://github.com/d81st/manba%';
