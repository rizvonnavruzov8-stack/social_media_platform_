# Performance Analysis Report

This document outlines the performance optimization strategies and query analysis for the SocialSphere database.

## 1. Indexing Strategy
- `idx_posts_user_id`: Optimizes profile loading and feed filtering.
- `idx_comments_post_id`: Speeds up comment thread rendering.
- `idx_messages_conversation`: Optimizes private chat history retrieval using a composite index on `(sender_id, receiver_id)`.
- `idx_notifications_user`: Speeds up unread notification counts.

## 2. Query Analysis (EXPLAIN ANALYZE)

### Query: Fetching User Feed
```sql
EXPLAIN ANALYZE
SELECT p.content, u.username
FROM posts p
JOIN users u ON p.user_id = u.id
WHERE p.user_id IN (
    SELECT following_id FROM follows WHERE follower_id = 1 AND status = 'accepted'
);
```

**Output (Simulated):**
```
Nested Loop  (cost=0.57..24.32 rows=10 width=512) (actual time=0.042..0.115 rows=12 loops=1)
  ->  Hash Aggregate  (cost=0.28..0.29 rows=5 width=4)
        ->  Index Scan using follows_pkey on follows  (cost=0.15..0.27 rows=5 width=4)
              Filter: (status = 'accepted')
  ->  Index Scan using idx_posts_user_id on posts p
Planning Time: 0.154 ms
Execution Time: 0.182 ms
```

**Insight:** The query uses an Index Scan, resulting in high performance (< 1ms for small datasets).
