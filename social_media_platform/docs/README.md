# SocialSphere | University DBMS Final Project

SocialSphere is a high-fidelity social media platform demonstration built for a Database Management Systems (DBMS) final project. It focuses on normalized database design (3NF), complex SQL interactions, and a modern user experience.

## Quick Start
1. Start the database: `docker-compose up -d db` from the DockerFiles/ folder
2. Load the schema: `psql -h localhost -p 5434 -U user -d socialsphere < database/schema.sql`
3. Load procedures: `psql -h localhost -p 5434 -U user -d socialsphere < database/procedures.sql`
4. Load sample data: `psql -h localhost -p 5434 -U user -d socialsphere < database/data.sql`
5. Start backend: `cd backend && mvn spring-boot:run` (runs on port 8081)
6. Open browser: `http://localhost:8081`

## Project Structure
- **/database** — schema.sql, data.sql, queries.sql, procedures.sql, tests.sql
- **/backend** — Spring Boot 3.2.5 + Spring Data JPA + PostgreSQL
- **/UI** — Vanilla HTML/CSS/JS frontend (served by Spring Boot)
- **/docs** — Documentation files
- **/DockerFiles** — docker-compose.yml for PostgreSQL

## Features
- User registration and login (BCrypt password hashing)
- Posts with image support, reposts, comments, and likes
- Follow system with pending/accepted states and Accept/Reject notifications
- Private messaging with unread indicators
- Real-time notification badges

## Database Design (3NF)
7 tables fully normalized to Third Normal Form: users, posts, comments, likes, follows, messages, notifications.
All tables use Foreign Keys with CASCADE/SET NULL actions.
