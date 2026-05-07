-- ==========================================
-- SocialSphere: Core Database Queries
-- Demonstrating CRUD and Advanced Analytics
-- ==========================================

-- 1. READ: Most Popular Posts (3+ Table JOIN + Aggregation)
SELECT
    p.id as post_id,
    p.content,
    u.username as author,
    COUNT(l.user_id) as total_likes,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as total_comments
FROM posts p
JOIN users u ON p.user_id = u.id
LEFT JOIN likes l ON p.id = l.post_id
GROUP BY p.id, u.username
HAVING COUNT(l.user_id) > 0
ORDER BY total_likes DESC, total_comments DESC;

-- 2. READ: Personalized Feed (Subquery + JOIN)
SELECT
    p.content,
    u.username,
    p.created_at
FROM posts p
JOIN users u ON p.user_id = u.id
WHERE p.user_id IN (
    SELECT following_id
    FROM follows
    WHERE follower_id = 1 AND status = 'accepted'
)
ORDER BY p.created_at DESC;

-- 3. UPDATE: Bulk update notification status
UPDATE notifications
SET status = 'read'
WHERE user_id = 1 AND type = 'follow_request' AND status = 'unread';

-- 4. DELETE: Cleanup inactive users
DELETE FROM users
WHERE id NOT IN (SELECT user_id FROM posts)
AND id NOT IN (SELECT following_id FROM follows)
AND username = 'mike_travels';

-- 5. COMPLEX: Engagement Analysis (Multiple Aggregates)
SELECT
    u.username,
    COUNT(DISTINCT p.id) as post_count,
    COUNT(DISTINCT f.follower_id) as follower_count
FROM users u
LEFT JOIN posts p ON u.id = p.user_id
LEFT JOIN follows f ON u.id = f.following_id AND f.status = 'accepted'
GROUP BY u.id, u.username
ORDER BY follower_count DESC;

-- 6. INSERT: Create a repost via the procedure
CALL create_repost(1, 3, 'This artwork by Sarah is stunning!');
