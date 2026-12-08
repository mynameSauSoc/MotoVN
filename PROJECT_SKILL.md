# PROJECT_SKILL.md — MotoVN White-Label Vehicle E-Commerce (`v2_auto`)

## Overview
Full-stack showroom & e-commerce platform for motorcycle/vehicle sales featuring white-label brand configuration, multi-branch inventory tracking (`xe_cu_the` by VIN/frame number), 10% deposit reservation, reducing-balance installment contracts (10%–50% down payment, 8%/year), dual-mode email notifications, and a complete Admin CRUD workspace.

## Architecture & Tech Stack
| Layer | Technology | Notes |
|---|---|---|
| Frontend | HTML5, Vanilla JS (ES6+ Modules), Tailwind CSS CDN + Custom CSS | Served by Express from `public/`. Zero React/Vue/TypeScript. |
| Backend | Node.js, Express 4, Sequelize 6, `mysql2`, `bcryptjs`, `jsonwebtoken`, `nodemailer` | Runs on `http://localhost:3002`. |
| Database | MariaDB 10.4+ / MySQL 8.0 (`v2_xe_may_`, XAMPP port `3307`) | Strict DDL + MySQL triggers + stored procedures; phpMyAdmin ready. |

## Key API Endpoints
- **Public Catalog & Config:**
  - `GET /api/cai-dat` — White-label shop settings
  - `GET /api/hang-xe`, `GET /api/dong-xe`, `GET /api/cua-hang`
  - `GET /api/xe-may`, `GET /api/xe-may/:id`, `GET /api/xe-may/so-sanh?ids=...`
  - `GET /api/tien-ich/danh-gia`, `GET /api/tien-ich/hinh-anh/:ma_xe`
- **Auth:**
  - `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/admin-check`
- **Customer Transactions (JWT `khach_hang`):**
  - `POST /api/thanh-toan/chot-gio-hang` — Atomic multi-item checkout (deposit / one-time / installment) + confirmation email
  - `GET /api/dat-coc`, `POST /api/dat-coc`, `PATCH /api/dat-coc/:id/huy`
  - `GET /api/don-hang`, `POST /api/don-hang`
  - `GET /api/thanh-toan`, `POST /api/thanh-toan`, `POST /api/thanh-toan/dat-coc`, `POST /api/thanh-toan/tra-truoc`, `POST /api/thanh-toan/tra-gop`
  - `GET /api/hop-dong-tra-gop`, `GET /api/lich-tra-gop/hop-dong/:ma_hop_dong`
  - `GET/POST/DELETE /api/tien-ich/yeu-thich`, `GET/POST/PATCH /api/tien-ich/lai-thu`, `POST /api/tien-ich/danh-gia`, `GET/PATCH /api/tien-ich/thong-bao`, `GET/POST /api/quan-ly/hoi-thoai`
- **Admin CRUD & Operations (JWT `admin`):**
  - `PUT /api/cai-dat` — Update white-label branding
  - `GET /api/xe-may/admin/danh-sach`, CRUD `/api/hang-xe`, `/api/dong-xe`, `/api/xe-may`, `/api/xe-cu-the`, `/api/cua-hang`, `/api/tien-ich/hinh-anh`
  - Order/Deposit/Payment/Contract approvals: `PATCH /api/dat-coc/:id/xac-nhan`, `PATCH /api/thanh-toan/:id/trang-thai`, `PATCH /api/don-hang/:id/trang-thai`, `POST /api/hop-dong-tra-gop`, `PATCH /api/hop-dong-tra-gop/:id/ky`, `PATCH /api/hop-dong-tra-gop/:id/tat-toan`
  - Account, test-drive, review moderation, support chat, and email log (`/api/email/lich-su`, `/api/email/preview/:filename`)

## Synchronization Checklist
When modifying any module:
1. Update DB schema + triggers in `V2_xemay.sql` & `database.sql` (test importability in phpMyAdmin).
2. Update Sequelize model & controller in `backend/`.
3. Update Vanilla JS UI (`public/index.html`, `public/admin.html`, `public/assets/js/`).
4. Verify with `node backend/scripts/checkDatabaseIntegrity.js` and E2E API/browser tests.
