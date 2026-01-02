# pgAdmin Troubleshooting Guide

## Common Issues and Solutions

### Issue 1: Infinite Login Loop or 500 Internal Server Error

**Symptoms:**
- pgAdmin shows infinite login redirect
- Console errors showing:
  ```
  Failed to load resource: the server responded with a status of 500 (INTERNAL SERVER ERROR)
  Refused to execute script from 'http://localhost:5050/browser/js/utils.js?ver=91100' 
  because its MIME type ('application/json') is not executable
  ```

**Solution:**
The pgAdmin container data is corrupted. Follow these steps to fix:

```bash
# 1. Stop pgAdmin container
docker compose down pgadmin

# 2. Remove corrupted pgAdmin volume
docker volume rm stms-backend_pgadmin_data

# 3. Start pgAdmin fresh
docker compose up -d pgadmin

# 4. Wait 10-15 seconds for pgAdmin to initialize
# Then access: http://localhost:5050
```

**Login Credentials:**
- Email: `admin@stms.com`
- Password: `admin123`

---

### Issue 2: Cannot Connect to Database from pgAdmin

**Symptoms:**
- "could not connect to server" error
- "failed to resolve host 'db'" error

**Solution:**
Use the correct hostname based on where you're connecting from:

#### From pgAdmin (inside Docker):
- **Host:** `stms-postgres` (Docker container name)
- **Port:** `5432`

#### From Host Machine (outside Docker):
- **Host:** `localhost`
- **Port:** `5432`

**Complete Connection Details:**
```
Host: stms-postgres
Port: 5432
Database: stms_db
Username: stms
Password: stms_password
```

---

### Issue 3: pgAdmin Port Already in Use

**Symptoms:**
```
Error: bind: address already in use
```

**Solution:**

**Option 1: Change Port** (Recommended)
Edit `docker-compose.yml`:
```yaml
pgadmin:
  ports:
    - '5051:80'  # Changed from 5050 to 5051
```

Then restart:
```bash
docker compose up -d pgadmin
```
Access at: http://localhost:5051

**Option 2: Stop Conflicting Service**
```bash
# Find what's using port 5050
netstat -ano | findstr :5050

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

---

### Issue 4: pgAdmin Shows Wrong Version or Old Data

**Solution:**
Completely reset pgAdmin:

```bash
# Stop and remove container
docker compose down pgadmin

# Remove volume
docker volume rm stms-backend_pgadmin_data

# Remove image to download fresh
docker rmi dpage/pgadmin4:latest

# Start fresh
docker compose up -d pgadmin
```

---

### Issue 5: "Password authentication failed for user"

**Symptoms:**
- Can access pgAdmin but cannot connect to database
- Error: "password authentication failed for user 'stms'"

**Solution:**

1. **Verify Database Credentials in `.env`:**
   ```env
   DATABASE_URL="postgresql://stms:stms_password@localhost:5432/stms_db?schema=public"
   ```

2. **Check docker-compose.yml:**
   ```yaml
   postgres:
     environment:
       - POSTGRES_USER=stms
       - POSTGRES_PASSWORD=stms_password
       - POSTGRES_DB=stms_db
   ```

3. **Reset Database Password:**
   ```bash
   # Access PostgreSQL container
   docker exec -it stms-postgres psql -U stms -d stms_db

   # Change password
   ALTER USER stms WITH PASSWORD 'stms_password';
   
   # Exit
   \q
   ```

---

### Issue 6: pgAdmin Container Keeps Restarting

**Check Logs:**
```bash
docker logs stms-pgadmin
```

**Common Causes:**

1. **Permission Issues:**
   ```bash
   # Remove volume and restart
   docker compose down pgadmin
   docker volume rm stms-backend_pgadmin_data
   docker compose up -d pgadmin
   ```

2. **Invalid Configuration:**
   - Check `docker-compose.yml` for syntax errors
   - Ensure environment variables are properly set

3. **Port Conflict:**
   - Change PGADMIN_PORT in docker-compose.yml

---

### Issue 7: Cannot Access pgAdmin from Browser

**Symptoms:**
- Browser shows "This site can't be reached"
- Connection timeout

**Solution:**

1. **Check if Container is Running:**
   ```bash
   docker compose ps
   ```
   pgAdmin should show status: `Up`

2. **Check Container Logs:**
   ```bash
   docker logs stms-pgadmin --tail 50
   ```

3. **Verify Port Binding:**
   ```bash
   docker port stms-pgadmin
   ```
   Should show: `80/tcp -> 0.0.0.0:5050`

4. **Try Different Browser:**
   - Clear cache and cookies
   - Try incognito/private mode
   - Try different browser (Chrome, Firefox, Edge)

5. **Check Firewall:**
   - Allow port 5050 in Windows Firewall
   - Temporarily disable firewall to test

---

## Quick Reset Guide

If you're experiencing any persistent issues with pgAdmin, use this quick reset:

```bash
# Full pgAdmin reset
docker compose down pgadmin
docker volume rm stms-backend_pgadmin_data
docker rmi dpage/pgadmin4:latest
docker compose pull pgadmin
docker compose up -d pgadmin

# Wait 15 seconds
# Access: http://localhost:5050
# Login: admin@stms.com / admin123
```

---

## Verifying Services

Check if all services are healthy:

```bash
# Check container status
docker compose ps

# Expected output:
# stms-postgres   running (healthy)
# stms-pgadmin    running
# stms-api        running (if started)

# Check logs
docker compose logs pgadmin --tail 20
docker compose logs postgres --tail 20

# Test database connection
docker exec -it stms-postgres psql -U stms -d stms_db -c "SELECT version();"
```

---

## Alternative Database Management Tools

If pgAdmin continues to have issues, you can use these alternatives:

### 1. DBeaver (Free)
- Download: https://dbeaver.io/download/
- Host: `localhost`
- Port: `5432`

### 2. Prisma Studio (Included)
```bash
npx prisma studio
```
Access at: http://localhost:5555

### 3. TablePlus (Free/Paid)
- Download: https://tableplus.com/
- Connection string: `postgresql://stms:stms_password@localhost:5432/stms_db`

### 4. psql (Command Line)
```bash
# From host
docker exec -it stms-postgres psql -U stms -d stms_db

# List tables
\dt

# View users
SELECT * FROM users;

# Exit
\q
```

---

## Getting Help

If you're still experiencing issues:

1. **Collect Information:**
   ```bash
   docker compose ps
   docker logs stms-pgadmin --tail 100 > pgadmin-logs.txt
   docker logs stms-postgres --tail 100 > postgres-logs.txt
   ```

2. **Check Environment:**
   - Node version: `node --version`
   - Docker version: `docker --version`
   - Docker Compose version: `docker compose version`

3. **Create GitHub Issue** with:
   - Error message
   - Steps to reproduce
   - Log files
   - System information

---

## Useful Commands

```bash
# Restart all services
docker compose restart

# View all volumes
docker volume ls

# Remove all stopped containers
docker container prune

# Remove unused volumes
docker volume prune

# Full cleanup (WARNING: Removes all data)
docker compose down -v
docker system prune -a --volumes
```

---

## Contact

For urgent issues or questions, contact the development team.
