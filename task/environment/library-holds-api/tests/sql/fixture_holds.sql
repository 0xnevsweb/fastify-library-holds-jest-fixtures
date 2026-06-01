INSERT INTO holds (book_id, patron_id, status, created_at)
SELECT b.id, 'patron-limit', 'active', '2026-01-01T00:00:00.000Z'
FROM books b
WHERE b.title = 'Building Microservices' AND b.author = 'Sam Newman';
