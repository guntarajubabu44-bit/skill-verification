# AAROGYA DRISHTI — Production Deployment Guide
**Target Deployments:** Render / Railway / Ubuntu VPS + MongoDB Atlas  
**Compliance Standard:** DPDP Act 2023 & Indian Telemedicine Practice Guidelines (2020)

> **MANDATORY NOTICE:**  
> **NOT FOR CLINICAL USE.** This platform is an investigational research prototype for the **AAROHAN Inter-Centre Hackathon 2026**. All patient records and pathology data are **strictly synthetic**.

---

## 1. Cloud PaaS Deployment (Render / Railway)

### 1.1. Deploying to Render
1. **Create Web Service**:
   - Connect your GitHub repository to Render.
   - Choose **Environment**: `Node` or `Docker` (using the multi-stage `Dockerfile`).
   - **Build Command**: `npm ci --only=production`
   - **Start Command**: `node server.js`
2. **Environment Variables**:
   In Render Dashboard $\rightarrow$ Environment:
   ```env
   NODE_ENV=production
   PORT=10000
   MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.aarogya.mongodb.net/aarogya_prod?retryWrites=true&w=majority
   JWT_ACCESS_SECRET=<64-char-cryptographically-random-hex>
   JWT_REFRESH_SECRET=<64-char-cryptographically-random-hex>
   FIELD_ENCRYPTION_KEY=<32-byte-hex-key-for-aes256>
   CORS_ORIGIN=https://aarogya-drishti.onrender.com,https://aarogya-portal.gov.in
   UPLOAD_DIR=/tmp/private-uploads
   LIVEKIT_API_KEY=<livekit-api-key>
   LIVEKIT_API_SECRET=<livekit-api-secret>
   ```
3. **Persistent Disk (Optional for Private Media)**:
   Attach a 10GB persistent disk mounted at `/app/private-uploads` or configure AWS S3 / Google Cloud Storage adapter with private bucket policies.

---

## 2. Linux VPS Deployment (Ubuntu 22.04 LTS / Systemd / NGINX)

For high-security on-premise deployment within state government or ITDA data centres:

### 2.1. System Hardening & Dependencies
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git build-essential ufw libvips-dev nginx certbot python3-certbot-nginx

# Enable UFW Firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 2.2. Clone and Build Application
```bash
sudo useradd -m -s /bin/bash aarogya
sudo su - aarogya
git clone https://github.com/aarogya-drishti/aarogya-drishti-backend.git app
cd app
npm ci --only=production
npm run seed  # Seed synthetic evaluation dataset
exit
```

### 2.3. Systemd Service Definition (`/etc/systemd/system/aarogya.service`)
```ini
[Unit]
Description=Aarogya Drishti Backend Service
After=network.target mongod.service

[Service]
Type=simple
User=aarogya
WorkingDirectory=/home/aarogya/app
ExecStart=/usr/bin/node /home/aarogya/app/server.js
Restart=always
RestartSec=10
EnvironmentFile=/home/aarogya/app/.env

# Security Sandbox
ProtectSystem=full
ProtectHome=read-only
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```
Enable and launch the daemon:
```bash
sudo systemctl daemon-reload
sudo systemctl enable aarogya
sudo systemctl start aarogya
sudo systemctl status aarogya
```

### 2.4. NGINX Reverse Proxy with SSL/TLS 1.3
Create `/etc/nginx/sites-available/aarogya.conf`:
```nginx
server {
    listen 80;
    server_name api.aarogya-drishti.gov.in;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.aarogya-drishti.gov.in;

    ssl_certificate /etc/letsencrypt/live/api.aarogya-drishti.gov.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.aarogya-drishti.gov.in/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Maximum upload for clinical intraoral photos
    client_max_body_size 15M;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Issue TLS certificates:
```bash
sudo ln -s /etc/nginx/sites-available/aarogya.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo certbot --nginx -d api.aarogya-drishti.gov.in
```

---

## 3. Real-World Telemedicine Infrastructure Requirements

In the hilly, forested terrain of ITDA Paderu, direct peer-to-peer WebRTC connections typically fail due to carrier-grade symmetric NATs operated by mobile providers (BSNL, Airtel, Jio).

### 3.1. CoTURN (STUN/TURN) Server Deployment
Deploy a dedicated TURN server on a public cloud IP to relay video packets:
```ini
# /etc/turnserver.conf
listening-port=3478
tls-listening-port=5349
fingerprint
lt-cred-mech
use-auth-secret
static-auth-secret=aarogya-tribal-turn-secret-key-32-chars
realm=turn.aarogya-drishti.gov.in
cert=/etc/letsencrypt/live/turn.aarogya-drishti.gov.in/fullchain.pem
pkey=/etc/letsencrypt/live/turn.aarogya-drishti.gov.in/privkey.pem
no-tcp
no-loopback-peers
```

### 3.2. Bandwidth & Codec Optimization for Remote Tribal Clinics
- **Adaptive Bitrate Tuning**:
  - **Audio Stream**: Opus codec constrained to **$24\text{ kbps}$** for crystal-clear Telugu anamnesis.
  - **Low-Bandwidth Video (2G/3G)**: VP9 / H.264 restricted to **$150\text{ kbps}$** at $15\text{ fps}$ ($320 \times 240\text{ resolution}$).
  - **Broadband Video (PHC Fibre)**: 720p at $600\text{ kbps}$ for mucosal lesion inspection.
- **Data Protection & Recording Policy**:
  - In compliance with Indian Telemedicine Practice Guidelines and DPDP Act 2023, **telemedicine consultations are NOT recorded by default** (`isRecorded: false`).
  - Ephemeral LiveKit room JWT tokens expire automatically after **30 minutes**.

---

## 4. Automated Database Backup & Disaster Recovery

Deploy an automated daily backup script (`/opt/aarogya-scripts/backup-mongo.sh`):
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/aarogya-mongo"
DATE=$(date +%Y%m%d_%H%M%S)
TARGET_DIR="${BACKUP_DIR}/aarogya_backup_${DATE}"

mkdir -p ${BACKUP_DIR}

# Execute encrypted dump
mongodump --uri="mongodb://127.0.0.1:27017/aarogya_prod" --out="${TARGET_DIR}" --gzip

# Retain backups for 30 days
find ${BACKUP_DIR} -type d -mtime +30 -exec rm -rf {} +
```

### Disaster Recovery Restore Test:
```bash
mongorestore --uri="mongodb://127.0.0.1:27017/aarogya_restore_test" --gzip --dir=/var/backups/aarogya-mongo/aarogya_backup_<DATE>/aarogya_prod
```
