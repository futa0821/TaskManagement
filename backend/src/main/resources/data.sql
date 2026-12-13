-- 初期データ。アプリ起動のたびに実行される(application.yml の spring.sql.init.mode: always)。
-- 列がまだ1件もないとき(初回)だけ入れる。2回目以降は何もしないので、画面で登録したカードは残る。
-- 列は データ設計書 4.1 の初期データ。カードは 優先度・期限あり/なし・説明あり/なし・期限切れ を混ぜたサンプル。
--
-- 1つの文にまとめている理由: 「列を今まさに入れた」ときだけ、カードも入れるため。
-- (カードを全部消したあとに再起動しても、サンプルは復活しない)
WITH new_columns AS (
    INSERT INTO columns (name, display_order)
    SELECT v.name, v.display_order
    FROM (VALUES ('未着手', 1), ('作業中', 2), ('完了', 3)) AS v(name, display_order)
    WHERE NOT EXISTS (SELECT 1 FROM columns)
    RETURNING id, name
)
INSERT INTO cards (column_id, title, description, priority, due_date, position, placed_at, created_at, updated_at)
SELECT c.id, v.title, v.description, v.priority, v.due_date, v.position, NOW(), NOW(), NOW()
FROM (VALUES
    ('未着手', '要件定義書を見直す', '機能要件の抜け漏れを確認する', '高', CURRENT_DATE + 3, 1),
    ('未着手', '買い物に行く', NULL, '中', NULL, 2),
    ('未着手', '請求書を送る', '期限切れのサンプル', '高', CURRENT_DATE - 2, 3),
    ('未着手', '部屋の掃除', NULL, '低', CURRENT_DATE + 14, 4),
    ('作業中', 'API を実装する', E'GET の API を作る。\n画面は不要。', '高', CURRENT_DATE + 1, 1),
    ('作業中', 'README を書く', NULL, '中', CURRENT_DATE, 2),
    ('作業中', '英語の勉強', '毎日30分', '低', NULL, 3),
    ('完了', 'DB を Docker で用意する', 'PostgreSQL 17', '高', CURRENT_DATE - 7, 1),
    ('完了', 'Spring Boot のひな型を作る', NULL, '中', CURRENT_DATE - 10, 2),
    ('完了', 'GitHub の運用ルールを決める', 'CLAUDE.md に記載', '中', NULL, 3)
) AS v(column_name, title, description, priority, due_date, position)
JOIN new_columns c ON c.name = v.column_name;
