# SocialSphere | Final Project Report

**Course**: Database Management Systems (DBMS)
**Project Title**: Social Media Platform Database System
**Date**: May 2026

---

## 1. Project Overview
SocialSphere is a comprehensive database design and application project that demonstrates the implementation of a social media backend. The project focuses on data integrity, relational mapping, and performance optimization in a multi-user environment.

## 2. Database Architecture
The database follows a **relational model** implemented in PostgreSQL, structured in **Third Normal Form (3NF)** to ensure zero data redundancy and high referential integrity.

### Key Entities:
- **Users**: Central account management with BCrypt password hashing.
- **Posts & Reposts**: Hierarchical content storage via self-referencing foreign key.
- **Interactions**: Many-to-many relationships for Likes and Follows with composite primary keys.
- **Messaging**: Private direct messaging with read/unread tracking.
- **Notifications**: Automated alert system triggered by DB events via PostgreSQL triggers.

## 3. Advanced SQL Implementation
- **Triggers**: `trg_notify_follow` — automated notification creation upon follow requests with duplicate guard.
- **Stored Procedures**: `create_repost` — encapsulated logic for reposting content and notifying the original author.
- **Views**: `unified_feed` simplifies frontend queries by abstracting complex JOINs between posts, authors, and original content.
- **Functions**: `get_user_summary` returns post/follower/following/likes counts using subqueries.
- **Constraints**: CHECK constraints ensure data quality (email format, follow-status validation, content non-empty).

## 4. Security & Performance
- **Security**: BCrypt password hashing, Content Security Policy (CSP) headers, XSS sanitization, session-based authentication.
- **Performance**: Strategic indexing on foreign keys and frequent query paths ensures sub-millisecond response times.

## 5. Conclusion
SocialSphere successfully demonstrates the practical application of DBMS concepts in a real-world scenario. The architecture is scalable, secure, and maintains strict data integrity through relational best practices.
