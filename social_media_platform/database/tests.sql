-- ==========================================
-- SocialSphere: Robust Data Integrity Tests
-- Uses Transactions to ensure tests are non-destructive
-- ==========================================

BEGIN;

DO $$
BEGIN
    -- 1. TEST: Email Uniqueness
    BEGIN
        INSERT INTO users (username, email, password_hash) VALUES ('fake_alex', 'alex@example.com', 'pass');
        RAISE EXCEPTION 'Test Failed: Duplicate email was accepted';
    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE 'Test Passed: Duplicate email was correctly rejected';
    END;

    -- 2. TEST: Self-Follow Constraint
    BEGIN
        INSERT INTO follows (follower_id, following_id) VALUES (2, 2);
        RAISE EXCEPTION 'Test Failed: Self-follow was accepted';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'Test Passed: Self-follow was correctly rejected';
    END;

    -- 3. TEST: Status Constraint
    BEGIN
        INSERT INTO follows (follower_id, following_id, status) VALUES (1, 4, 'invalid_status');
        RAISE EXCEPTION 'Test Failed: Invalid follow status was accepted';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'Test Passed: Invalid follow status was correctly rejected';
    END;

    -- 4. TEST: Cascade Delete
    BEGIN
        INSERT INTO users (id, username, email, password_hash) VALUES (999, 'test_user', 'test@test.com', 'pass');
        INSERT INTO posts (id, user_id, content) VALUES (999, 999, 'Test content');
        DELETE FROM users WHERE id = 999;
        IF EXISTS (SELECT 1 FROM posts WHERE id = 999) THEN
            RAISE EXCEPTION 'Test Failed: Post was not deleted via cascade';
        ELSE
            RAISE NOTICE 'Test Passed: Cascade delete worked correctly';
        END IF;
    END;

    -- 5. TEST: Trigger Guard for Notifications
    BEGIN
        INSERT INTO follows (follower_id, following_id) VALUES (2, 5);
        IF (SELECT COUNT(*) FROM notifications WHERE user_id = 5 AND from_user_id = 2) > 1 THEN
            RAISE EXCEPTION 'Test Failed: Duplicate notification created';
        ELSE
            RAISE NOTICE 'Test Passed: Notification trigger guard worked';
        END IF;
    END;

END $$;

ROLLBACK;
