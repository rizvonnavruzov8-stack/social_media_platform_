# Scalability & Future Roadmap

## 1. Vertical Scaling
The PostgreSQL instance can be scaled vertically by increasing CPU and RAM. `shared_buffers` and `effective_cache_size` would be tuned to accommodate the growing working set.

## 2. Horizontal Scaling (Read Replicas)
As read traffic increases, Read Replicas would be implemented:
- **Primary Node**: Handles all writes (INSERT/UPDATE/DELETE).
- **Secondary Nodes**: Handle all SELECT queries.
This is effective for social media apps where read-to-write ratios are often 100:1.

## 3. Database Sharding
For write bottlenecks, Application-Level Sharding or Citus Data would be used. Users would be sharded based on `user_id`.

## 4. Caching Layer
Redis would be introduced to store:
- Session data.
- Global trending posts.
- Computed unread notification counts.

## 5. Media Storage
Photos are currently handled as Base64 strings. At scale, these would move to Object Storage (S3/GCS), with only URLs stored in the database.
