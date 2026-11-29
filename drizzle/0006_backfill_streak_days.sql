-- Die Serie liest nur noch practice_day. Einmalig jeden Berliner Tag mit Bewertung nachtragen.
-- reviewed_at ist UTC ohne Zeitzone gespeichert.
INSERT INTO "practice_day" ("user_id", "day")
SELECT DISTINCT "user_id", to_char(("reviewed_at" at time zone 'UTC') at time zone 'Europe/Berlin', 'YYYY-MM-DD')
FROM "review_log"
ON CONFLICT DO NOTHING;
