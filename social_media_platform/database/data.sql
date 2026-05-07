-- ==========================================
-- SocialSphere: Sample Data
-- ==========================================

INSERT INTO users (id, username, email, password_hash, bio) VALUES
(1, 'alex_dev', 'alex@example.com', 'scrypt:mock:1000:alex_pass', 'Full-stack developer | DBMS enthusiast'),
(2, 'sarah_art', 'sarah@example.com', 'scrypt:mock:1000:sarah_pass', 'Digital artist and illustrator'),
(3, 'mike_travels', 'mike@example.com', 'scrypt:mock:1000:mike_pass', 'Exploring the world one city at a time'),
(4, 'julia_codes', 'julia@example.com', 'scrypt:mock:1000:julia_pass', 'CS student @ University of Tech'),
(5, 'tech_insider', 'news@tech.com', 'scrypt:mock:1000:tech_pass', 'Daily tech news and deep dives');

SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

INSERT INTO posts (id, user_id, content, parent_post_id) VALUES
(1, 1, 'Just finished the 3NF schema for SocialSphere! Feeling productive.', NULL),
(2, 1, 'Does anyone have tips for optimizing PostgreSQL indexes?', NULL),
(3, 2, 'Check out my new digital painting of the neon skyline.', NULL),
(4, 3, 'Tokyo is absolutely breathtaking at night. #travel #japan', NULL),
(5, 4, 'Studying for my DBMS final. Normalization is actually quite interesting!', NULL),
(6, 2, 'Wow, Alex! This project is looking great.', 1);

SELECT setval('posts_id_seq', (SELECT MAX(id) FROM posts));

INSERT INTO comments (post_id, user_id, content) VALUES
(1, 2, 'Great work Alex! The ER diagram looks very clean.'),
(1, 4, 'Normalization is key! Can I see the schema?'),
(3, 1, 'The lighting in this piece is incredible, Sarah.'),
(4, 3, 'Missing those Tokyo nights already.');

INSERT INTO likes (user_id, post_id) VALUES
(1, 3), (1, 4), (2, 1), (2, 4), (4, 1), (4, 2), (5, 1);

INSERT INTO follows (follower_id, following_id, status) VALUES
(1, 2, 'accepted'),
(1, 3, 'accepted'),
(2, 1, 'accepted'),
(4, 1, 'accepted'),
(5, 1, 'pending');

INSERT INTO notifications (user_id, from_user_id, type, status) VALUES
(1, 5, 'follow_request', 'unread'),
(1, 2, 'post_like', 'read'),
(1, 4, 'comment', 'unread');

INSERT INTO messages (sender_id, receiver_id, content) VALUES
(1, 2, 'Hey Sarah, your art is amazing!'),
(2, 1, 'Thanks Alex! Your project sounds really cool.');
