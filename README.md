# Microservices Event-Driven Architecture with NATS JetStream

A production-ready, highly available microservices-based system consisting of **API Gateway**, **User Service**, and **Notification Service**, communicating asynchronously and securely via **NATS (JetStream)** without REST APIs or WebSockets between backend services.

---

## 📐 Architecture Overview

```mermaid
flowchart TD
    Client[Client / Postman / Frontend] -->|HTTP REST + JWT| Gateway[API Gateway Service]
    
    subgraph Microservices Internal Network (Pure NATS Messaging)
        Gateway -->|NATS Request-Reply RPC| NATS[NATS Server with JetStream]
        UserSvc[User Service] <-->|NATS RPC & JetStream Publisher| NATS
        NotifSvc[Notification Service] <-->|JetStream Durable Consumer Group| NATS
    end

    UserSvc -->|SQLite Storage| UserDB[(User Database)]
    NotifSvc -->|SQLite Audit Log| NotifDB[(Notification Audit DB)]
```

### Components Summary

1. **API Gateway (`api-gateway`)**
   - Single point of entry for client HTTP REST requests.
   - Handles security (JWT verification, Helmet headers, IP rate limiting, input validation using Zod).
   - Routes requests to internal microservices via **NATS Request-Reply (RPC)** pattern.
   - Standardizes error responses and masks internal implementation details.

2. **User Service (`user-service`)**
   - Manages user accounts, authentication (bcrypt password hashing), and profile states.
   - Listens for NATS RPC requests on `user.req.*`.
   - Persists data in SQLite database with index constraints.
   - Publishes durable, asynchronous events to NATS JetStream stream `USER_EVENTS` (`user.events.registered`, `user.events.login_alert`, `user.events.profile_updated`).

3. **Notification Service (`notification-service`)**
   - Purely event-driven consumer microservice.
   - Subscribes to `user.events.>` using a **JetStream Durable Consumer** (`notification-consumer-group`).
   - Implements message processing, email template rendering, and delivery simulation.
   - Explicit message acknowledgment (`ack()`) on success and negative acknowledgment (`nak()`) on failures for automatic retries.
   - Stores notification audit logs in a dedicated SQLite database and responds to NATS RPC queries (`notification.req.list`).

---

## 🔒 Security & Production-Ready Standards

- **Secure Inter-Service Communication**: Microservices connect to NATS broker using secret token authentication (`NATS_AUTH_TOKEN`).
- **No REST/WebSockets Between Services**: Internal backend services communicate strictly over NATS.
- **Authentication & Authorization**: Stateless JWT (JSON Web Token) authentication enforced at API Gateway.
- **Input Validation**: Strict validation schemas using Zod to prevent SQL injection and malformed inputs.
- **Environment Isolation**: Sensitive secrets and ports maintained in `.env`.
- **Reliable Event Streaming**: NATS JetStream persistent stream storage ensures message durability across service restarts.

---

## 🚀 Getting Started

### Prerequisites

- [Docker Engine & Docker Compose](https://docs.docker.com/get-docker/) (Recommended)
- OR [Node.js (v20+)](https://nodejs.org/) & [NATS Server](https://docs.nats.io/running-a-nats-service/introduction/installation) installed locally.

---

### Option 1: Run with Docker Compose (One-Command Setup)

1. Clone or navigate to the repository directory:
   ```bash
   cd microservices-nats-assignment
   ```

2. Start all services and NATS broker:
   ```bash
   docker compose up --build
   ```

3. The services will start on:
   - **API Gateway**: `http://localhost:3000`
   - **NATS Monitoring Dashboard**: `http://localhost:8222`

4. Run automated E2E tests:
   ```bash
   npm run test:e2e
   ```

---

### Option 2: Run Locally (Standalone Node.js)

1. Start NATS server with JetStream enabled:
   ```bash
   nats-server -js --auth secret-nats-token-2026
   ```

2. Build all TypeScript packages:
   ```bash
   npm run build:all
   ```

3. Start each service in separate terminal windows:
   ```bash
   # Terminal 1: User Service
   cd user-service && npm run dev

   # Terminal 2: Notification Service
   cd notification-service && npm run dev

   # Terminal 3: API Gateway
   cd api-gateway && npm run dev
   ```

---

## 📖 API Documentation & Example Requests

### 1. Health Check
- **Endpoint**: `GET /health`
- **Description**: Public health check for API Gateway.
- **cURL Request**:
  ```bash
  curl -X GET http://localhost:3000/health
  ```
- **Response (200 OK)**:
  ```json
  {
    "status": "UP",
    "service": "API Gateway",
    "timestamp": "2026-08-10T12:00:00.000Z"
  }
  ```

---

### 2. User Registration
- **Endpoint**: `POST /api/auth/register`
- **Description**: Registers a new user account and triggers an asynchronous `user.events.registered` event to NATS JetStream.
- **cURL Request**:
  ```bash
  curl -X POST http://localhost:3000/api/auth/register \
    -H "Content-Type: application/json" \
    -d '{
      "email": "jane.doe@example.com",
      "password": "SecurePassword123!",
      "fullName": "Jane Doe"
    }'
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "usr_1723290000000_abc12",
        "email": "jane.doe@example.com",
        "fullName": "Jane Doe",
        "createdAt": "2026-08-10T12:00:00.000Z",
        "updatedAt": "2026-08-10T12:00:00.000Z"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```

---

### 3. User Login
- **Endpoint**: `POST /api/auth/login`
- **Description**: Authenticates user credentials and triggers an asynchronous `user.events.login_alert` event.
- **cURL Request**:
  ```bash
  curl -X POST http://localhost:3000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{
      "email": "jane.doe@example.com",
      "password": "SecurePassword123!"
    }'
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "usr_1723290000000_abc12",
        "email": "jane.doe@example.com",
        "fullName": "Jane Doe"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```

---

### 4. Fetch User Profile (Protected)
- **Endpoint**: `GET /api/users/profile`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **cURL Request**:
  ```bash
  curl -X GET http://localhost:3000/api/users/profile \
    -H "Authorization: Bearer YOUR_JWT_TOKEN"
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "usr_1723290000000_abc12",
      "email": "jane.doe@example.com",
      "fullName": "Jane Doe",
      "createdAt": "2026-08-10T12:00:00.000Z",
      "updatedAt": "2026-08-10T12:00:00.000Z"
    }
  }
  ```

---

### 5. Update Profile (Protected)
- **Endpoint**: `PUT /api/users/profile`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **cURL Request**:
  ```bash
  curl -X PUT http://localhost:3000/api/users/profile \
    -H "Authorization: Bearer YOUR_JWT_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "fullName": "Jane Smith"
    }'
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "usr_1723290000000_abc12",
      "email": "jane.doe@example.com",
      "fullName": "Jane Smith",
      "updatedAt": "2026-08-10T12:05:00.000Z"
    }
  }
  ```

---

### 6. Get Notification History Audit Log (Protected)
- **Endpoint**: `GET /api/notifications`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Description**: Returns all notifications asynchronously generated by NATS JetStream events for the authenticated user.
- **cURL Request**:
  ```bash
  curl -X GET http://localhost:3000/api/notifications \
    -H "Authorization: Bearer YOUR_JWT_TOKEN"
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "notif_1723290005000_xyz89",
        "userId": "usr_1723290000000_abc12",
        "email": "jane.doe@example.com",
        "type": "WELCOME_EMAIL",
        "title": "Welcome to Pulse Platform, Jane Doe!",
        "body": "Hi Jane Doe,\n\nThank you for registering with us...",
        "status": "DELIVERED",
        "attempts": 1,
        "timestamp": "2026-08-10T12:00:01.000Z"
      }
    ]
  }
  ```

---

## ⚡ Event Reliability & Failure Handling Strategy

1. **Persistent JetStream Streams**:
   Events are stored on disk inside NATS JetStream stream `USER_EVENTS`. If the Notification Service goes offline or crashes, messages remain safely queued on the broker.
2. **Durable Consumer Groups**:
   `notification-consumer-group` retains sequence offset. When the Notification Service resumes, it picks up processing right where it left off.
3. **Explicit Acknowledgments (`ack`/`nak`)**:
   Messages are only acknowledged (`msg.ack()`) after successfully processing and saving to the audit database. If processing fails due to temporary network issues, `msg.nak()` signals NATS to redeliver the event after exponential backoff.
4. **Max Delivery & Dead Letter Queue Strategy**:
   The consumer specifies `max_deliver: 5`. Messages failing 5 times are routed out of the active consumer queue to prevent poison pill loops.

---

## 🧪 Automated End-to-End Testing

Run the automated integration test script to verify the full flow:
```bash
npm run test:e2e
```
This script executes health checks, user registration, login, profile queries, updates, and verifies JetStream event consumption by querying the Notification Audit Log.
