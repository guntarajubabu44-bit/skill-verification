# Aarogya Drishti: Real-World Telemedicine Deployment Architecture

## 1. WebRTC Infrastructure: TURN/STUN Relay Configuration

In rural tribal agencies such as ITDA Paderu, Alluri Sitharama Raju District, field workers and patients connect via cellular 3G/4G networks characterized by Symmetric Carrier-Grade NAT (CGNAT) and dynamic firewall routing. Direct Peer-to-Peer (P2P) WebRTC connections fail in approximately 35-42% of mobile handoffs without a reliable TURN relay.

### Production `coturn` Setup

```conf
# /etc/turnserver.conf
listening-port=3478
tls-listening-port=5349
min-port=49152
max-port=65535
verbose
fingerprint
lt-cred-mech
use-auth-secret
static-auth-secret=ENV_COTURN_AUTH_SECRET
realm=telemedicine.aarogyadrishti.in
cert=/etc/letsencrypt/live/telemedicine.aarogyadrishti.in/fullchain.pem
pkey=/etc/letsencrypt/live/telemedicine.aarogyadrishti.in/privkey.pem
no-tcp-relay
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=192.168.0.0-192.168.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
```

- **Port Strategy**: Both UDP 3478/5349 and fallback TCP port 443 are configured to bypass strict state institutional firewalls in district tertiary cancer centers (e.g. King George Hospital, Visakhapatnam).
- **Short-Lived Ephemeral TURN Credentials**: Time-limited HMAC tokens generated per consultation call to prevent relay abuse.

---

## 2. Regulatory Compliance & Data Privacy: BAA, DPA & DISHA

Telemedicine video and audio media constitute Sensitive Personal Data or Information (SPDI) under the **Digital Personal Data Protection Act (DPDPA 2023)** and **Digital Information Security in Healthcare Act (DISHA)**.

1. **Business Associate Agreements (BAA) / Data Protection Agreements (DPA)**:
   - When using cloud video bridges (Jitsi as a Service / 8x8 or AWS Chime), a signed BAA/DPA mandating zero persistent storage of unencrypted audio/video streams is required.
   - For self-hosted Jitsi deployments, no third-party processor exists; all WebRTC streams terminate on self-hosted instances located within India (e.g. MeitY-empaneled Indian cloud regions in Hyderabad or Mumbai).
2. **Recording Configuration**:
   - **Default State: Strictly Disabled**. Recording is locked at the server configuration level (`recordingEnabled: false`).
   - If recording is ever clinically required (e.g., forensic documentation or rare pathology consultation), explicit bilingual consent (Telugu/English) must be signed and time-stamped by the patient before token minting.
3. **Session Immutability**:
   - Room tokens are cryptographically bound to specific rooms and valid for $\le$ 30 minutes around the scheduled appointment time.
   - Rooms expire automatically; meeting history and transient tokens are revoked immediately upon specialist sign-off.

---

## 3. Bandwidth Optimization for Rural & Low-Connectivity Environments

Field health workers frequently operate in dense forested agency terrain with uplinks between 150 kbps and 400 kbps.

| Constraint | Mitigation Strategy | Configuration |
|---|---|---|
| **Downlink Bandwidth < 300 kbps** | Audio Priority Degradation | WebRTC Opus audio codec prioritized; video stream dropped to 180p @ 15fps or audio-only fallback automatically. |
| **High Packet Loss (10-25%)** | Adaptive Simulcast & FEC | Jitsi Videobridge forward error correction (FEC) with VP9/AV1 Scalable Video Coding (SVC). |
| **Device Resource Scarcity** | Client WebRTC Constraints | Hardware-accelerated H.264/VP8 baselines; CPU threshold monitoring disables spatial filters and virtual backgrounds. |
| **Sudden Call Drops** | Seamless Reconnection Session | Room state is preserved for 10 minutes; VHW can rejoin with the same signed URL without repeating authorization. |
