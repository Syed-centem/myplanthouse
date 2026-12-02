# MyPlantHouse — Full-Stack Botanical E-Commerce Platform

## Quick Start
1. Open `.env` in the project root and set:
   - `DB_PASSWORD` (your local MySQL 8 password; the `verdantleaf` database is auto-created on startup)
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `VITE_RAZORPAY_KEY_ID` (from Razorpay Dashboard -> Settings -> API Keys)
2. Double-click `start-all.bat` (or run `mvn spring-boot:run` in `/backend` and `npm run dev` in `/frontend`).
3. Visit `http://localhost:5173`.

## Seed Accounts & Promo Codes
- **Admin:** `admin@verdantleaf.com` / `Admin@1234`
- **Customer:** `aria@verdantleaf.com` / `PlantLover@123`
- **Promo Codes:** `GREEN20` (20% off ₹999+), `PLANT100` (₹100 off ₹499+), `FREESHIP` (free shipping ₹299+)
