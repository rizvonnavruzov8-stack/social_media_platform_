# Deployment Configuration

## 1. Local Development
Start the database container:
```bash
cd DockerFiles
docker-compose up -d db
```

Run the Spring Boot backend (port 8081):
```bash
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
cd backend
mvn spring-boot:run
```

Access the app at `http://localhost:8081`

## 2. Environment Variables
Required for production:
- `DB_HOST`: Database server address
- `DB_PORT`: Database port (5434 for local Docker)
- `DB_USER`: user
- `DB_PASS`: password
- `DB_NAME`: socialsphere
