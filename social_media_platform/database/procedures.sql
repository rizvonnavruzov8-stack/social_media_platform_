-- ==========================================
-- SocialSphere: Stored Procedures & Triggers
-- Business Logic implemented at the DB Layer
-- ==========================================

-- 1. TRIGGER: Auto-Notification on Follow Request
CREATE OR REPLACE FUNCTION notify_follow_request()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM notifications
        WHERE user_id = NEW.following_id
        AND from_user_id = NEW.follower_id
        AND type = 'follow_request'
        AND status = 'unread'
    ) THEN
        INSERT INTO notifications (user_id, from_user_id, type, status)
        VALUES (NEW.following_id, NEW.follower_id, 'follow_request', 'unread');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notify_follow ON follows;
CREATE TRIGGER trg_notify_follow
AFTER INSERT OR UPDATE ON follows
FOR EACH ROW
EXECUTE FUNCTION notify_follow_request();


-- 2. PROCEDURE: Create a Repost
CREATE OR REPLACE PROCEDURE create_repost(
    p_user_id INTEGER,
    p_original_post_id INTEGER,
    p_comment TEXT
)
AS $$
DECLARE
    v_orig_author_id INTEGER;
BEGIN
    SELECT user_id INTO v_orig_author_id FROM posts WHERE id = p_original_post_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Original post with ID % not found', p_original_post_id;
    END IF;

    INSERT INTO posts (user_id, content, parent_post_id)
    VALUES (p_user_id, p_comment, p_original_post_id);

    INSERT INTO notifications (user_id, from_user_id, type, status)
    VALUES (v_orig_author_id, p_user_id, 'repost', 'unread');
END;
$$ LANGUAGE plpgsql;


-- 3. VIEW: Unified Feed View
CREATE OR REPLACE VIEW unified_feed AS
SELECT
    p.id as post_id,
    p.content,
    p.image_url,
    p.created_at,
    u.username as author,
    orig_u.username as original_author,
    orig_p.content as original_content
FROM posts p
JOIN users u ON p.user_id = u.id
LEFT JOIN posts orig_p ON p.parent_post_id = orig_p.id
LEFT JOIN users orig_u ON orig_p.user_id = orig_u.id;


-- 4. FUNCTION: Get User Stats
CREATE OR REPLACE FUNCTION get_user_summary(p_user_id INTEGER)
RETURNS TABLE(
    post_count BIGINT,
    follower_count BIGINT,
    following_count BIGINT,
    total_likes_received BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        (SELECT COUNT(*) FROM posts WHERE user_id = p_user_id),
        (SELECT COUNT(*) FROM follows WHERE following_id = p_user_id AND status = 'accepted'),
        (SELECT COUNT(*) FROM follows WHERE follower_id = p_user_id AND status = 'accepted'),
        (SELECT COUNT(l.user_id) FROM likes l JOIN posts p ON l.post_id = p.id WHERE p.user_id = p_user_id);
END;
$$ LANGUAGE plpgsql;
