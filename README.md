# AAROGYA DRISHTI (ఆరోగ్య దృష్టి)
## Community AI-Assisted Oral Cancer Screening & Tele-Oncology Platform
### AAROHAN Inter-Centre Hackathon 2026 | ITDA Paderu, Alluri Sitharama Raju District, Andhra Pradesh

---

## Front-End Telemedicine & Video Consultation Deployment Requirements

The video teleconsultation module integrates encrypted WebRTC audio/video consultations linking Primary Health Centres (PHCs) in tribal agency tracts to tertiary cancer specialists at King George Hospital (KGH) Visakhapatnam.

### 1. Mandatory HTTPS & Secure Context
* **W3C Security Constraint:** The browser API `navigator.mediaDevices.getUserMedia` requires a Secure Context (`https://` or `http://localhost` for development).
* **Production Reverse Proxy:** Must terminate TLS 1.3 on NGINX or Cloudflare with modern cipher suites. Insecure HTTP origins will fail camera/mic initialization immediately.

### 2. Browser Camera & Microphone Permissions
* **Permission Gate:** The platform implements a dedicated **Pre-Join Device Check (`DevicePreCheck.jsx`)** verifying camera self-view and live microphone volume levels before granting room entry.
* **Permission Recovery:** If the user denies hardware permissions, the system displays an alert with explicit browser unblocking guidance and allows one-click fallback to **Low-Bandwidth Audio-Only Mode**.

### 3. WebRTC NAT Traversal (STUN / TURN Infrastructure)
* **Challenge:** Rural tribal health centers (PHC G. Madugula, CHC Chintapalli) frequently operate behind Carrier-Grade NAT (CGNAT) on cellular links (BSNL, Airtel).
* **Configuration:**
  - **STUN:** Standard Google STUN (`stun:stun.l.google.com:19302`) for open NAT discovery.
  - **Coturn / Jitsi TURN Server:** Highly recommended production deployment of `coturn` over TCP port 443 with TLS (`turns://turn.aarogyadrishti.in:443`) to guarantee connectivity even through restrictive enterprise or hospital firewalls.

### 4. Bandwidth Requirements & Adaptive Fallback
To ensure accessibility in low-connectivity tribal hamlets:
| Mode | Downlink | Uplink | Audio/Video Codec | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **High-Definition 720p** | $\ge 1.2$ Mbps | $\ge 800$ kbps | VP9 / Opus 48kbps | High-speed fiber/4G PHC connections |
| **Standard 360p** | $500$ kbps | $350$ kbps | VP8 / Opus 32kbps | Variable 4G rural mobile connections |
| **Audio-Only Fallback** | $\ge 24$ kbps | $\ge 24$ kbps | Opus Wideband 24kbps | 2G/3G tribal hill terrain (Paderu agency) |

### 5. Teleconsultation Privacy & Token Security
* **Short-Lived Room Tokens:** Teleconsultation room JWT tokens expire within 30 minutes and are issued only to authenticated clinicians, patients, and assigned frontline health workers.
* **URL Sanitization:** Meeting tokens are **never** embedded in shareable query parameters or persistent browser history; URLs are purged upon room initialization.
* **Statutory Privacy:** Meeting recording is **disabled by default** (`recordingEnabled: false`), and a persistent, high-contrast privacy indicator (`Recording: OFF (Privacy Active)`) is rendered during all active consultations.
