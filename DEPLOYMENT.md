# 🚀 Deployment Guide

## Production Deployment

### Prerequisites

- Docker and Docker Compose
- Domain name (optional)
- SSL certificate (for HTTPS)
- Environment variables configured

### 1. Environment Configuration

Create production environment files:

**Backend (.env.production)**
```env
NODE_ENV=production
PORT=3001
DB_HOST=mysql
DB_PORT=3306
DB_NAME=mini_investment_platform_prod
DB_USER=investment_user
DB_PASSWORD=your-secure-database-password
JWT_SECRET=your-super-secure-jwt-secret-key
JWT_EXPIRES_IN=24h
EMAIL_HOST=your-smtp-host
EMAIL_PORT=587
EMAIL_USER=your-email@domain.com
EMAIL_PASSWORD=your-email-password
EMAIL_FROM=noreply@yourdomain.com
OPENAI_API_KEY=your-openai-api-key
FRONTEND_URL=https://yourdomain.com
REDIS_URL=redis://redis:6379
```

**Frontend (.env.production)**
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_APP_NAME=Mini Investment Platform
NEXT_PUBLIC_ENVIRONMENT=production
```

### 2. Docker Production Setup

**docker-compose.prod.yml**
```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    container_name: investment_mysql_prod
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MYSQL_DATABASE: ${DB_NAME}
      MYSQL_USER: ${DB_USER}
      MYSQL_PASSWORD: ${DB_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
      - ./mysql/init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "3306:3306"
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      timeout: 20s
      retries: 10

  redis:
    image: redis:7-alpine
    container_name: investment_redis_prod
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      timeout: 3s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: investment_backend_prod
    environment:
      - NODE_ENV=production
    env_file:
      - .env.production
    ports:
      - "3001:3001"
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      timeout: 10s
      retries: 5

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        - NEXT_PUBLIC_API_URL=https://api.yourdomain.com
    container_name: investment_frontend_prod
    environment:
      - NODE_ENV=production
    env_file:
      - .env.production
    ports:
      - "3000:3000"
    depends_on:
      - backend
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000"]
      timeout: 10s
      retries: 5

  nginx:
    image: nginx:alpine
    container_name: investment_nginx_prod
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend
    restart: unless-stopped

volumes:
  mysql_data:
  redis_data:
```

### 3. Nginx Configuration

**nginx/nginx.conf**
```nginx
events {
    worker_connections 1024;
}

http {
    upstream frontend {
        server frontend:3000;
    }

    upstream backend {
        server backend:3001;
    }

    server {
        listen 80;
        server_name yourdomain.com www.yourdomain.com;
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name yourdomain.com www.yourdomain.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
        ssl_prefer_server_ciphers off;

        # Frontend
        location / {
            proxy_pass http://frontend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Backend API
        location /api/ {
            proxy_pass http://backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Health check
        location /health {
            proxy_pass http://backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

### 4. Deployment Commands

```bash
# Build and start production services
docker-compose -f docker-compose.prod.yml up -d

# Check service status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Update services
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d

# Stop services
docker-compose -f docker-compose.prod.yml down
```

### 5. SSL Certificate Setup

**Using Let's Encrypt (Certbot)**
```bash
# Install Certbot
sudo apt-get update
sudo apt-get install certbot

# Generate certificate
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Copy certificates to nginx directory
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ./nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ./nginx/ssl/key.pem
```

### 6. Database Backup

**Backup Script (backup.sh)**
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
DB_NAME="mini_investment_platform_prod"

# Create backup directory
mkdir -p $BACKUP_DIR

# Create database backup
docker exec investment_mysql_prod mysqldump -u root -p$DB_ROOT_PASSWORD $DB_NAME > $BACKUP_DIR/backup_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/backup_$DATE.sql

# Remove backups older than 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete

echo "Backup completed: backup_$DATE.sql.gz"
```

### 7. Monitoring Setup

**Health Check Script (health-check.sh)**
```bash
#!/bin/bash

# Check if services are running
check_service() {
    local service=$1
    local url=$2
    
    if curl -f -s $url > /dev/null; then
        echo "✅ $service is healthy"
        return 0
    else
        echo "❌ $service is unhealthy"
        return 1
    fi
}

# Check all services
check_service "Frontend" "https://yourdomain.com"
check_service "Backend" "https://yourdomain.com/health"
check_service "Database" "mysql://localhost:3306"

# Send alert if any service is down
if [ $? -ne 0 ]; then
    # Send notification (email, Slack, etc.)
    echo "Alert: Some services are down!"
fi
```

### 8. Performance Optimization

**Dockerfile Optimizations**
```dockerfile
# Multi-stage build for smaller images
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

### 9. Security Considerations

1. **Environment Variables**: Never commit sensitive data. The backend will not start in production without a private `JWT_SECRET`
2. **Database Security**: Use strong passwords and limit access. In production, set `DB_SSL=true` and give MySQL a trusted certificate. `mysql/init.sql` creates demo accounts, including an admin, with published passwords: delete them or change their passwords before going live
3. **SSL/TLS**: Always use HTTPS in production
4. **Firewall**: Configure proper firewall rules
5. **Updates**: Keep all dependencies updated
6. **Monitoring**: Set up proper logging and monitoring
7. **Backups**: Regular automated backups
8. **Rate Limiting**: Implement proper rate limiting

### 10. Scaling Considerations

**Horizontal Scaling**
```yaml
# Scale backend services
docker-compose -f docker-compose.prod.yml up -d --scale backend=3

# Use load balancer for multiple backend instances
# Update nginx configuration to handle multiple backend servers
```

**Database Scaling**
- Consider read replicas for read-heavy workloads
- Implement connection pooling
- Use Redis for caching frequently accessed data

### 11. Troubleshooting

**Common Issues**
1. **Database Connection**: Check database credentials and network connectivity
2. **SSL Certificate**: Verify certificate validity and configuration
3. **Memory Issues**: Monitor container memory usage
4. **Disk Space**: Ensure sufficient disk space for logs and data

**Debug Commands**
```bash
# Check container logs
docker logs investment_backend_prod
docker logs investment_frontend_prod

# Check resource usage
docker stats

# Access container shell
docker exec -it investment_backend_prod sh
```

This deployment guide provides a comprehensive approach to deploying the Mini Investment Platform in a production environment with proper security, monitoring, and scalability considerations.
