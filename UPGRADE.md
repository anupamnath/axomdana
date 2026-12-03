# Axom Dana — Petiza Pro Upgrade

A major upgrade: a warm, playful **Petiza-inspired storefront**, a **systematic delivery pipeline**, **GST invoices**, **SMTP email notifications**, **customer CRM**, **coupons**, **analytics** and **CSV exports** — on the existing React + Express + PostgreSQL stack.

## What's new

### Storefront (Petiza-style)
- Warm cream/orange/green palette, rounded sticker badges, Baloo 2 + Nunito fonts.
- Homepage: hero slider, USP strip, category cards, Deal of the Day countdown, coupon banner, new arrivals, best sellers, customer delivery photos, feeding tips.
- Shop with category/price filters, sort & pagination; product page with reviews tabs & related items.
- Slide-in cart drawer, full cart, checkout with address book, coupons & UPI QR payment.
- Order tracking timeline + public tracking page (`/track` — order ID + phone).
- Wishlist, account (profile + address book), login/register.

### Delivery management
- 7-stage pipeline: pending -> confirmed -> processing -> shipped -> out_for_delivery -> delivered (+ cancelled).
- Every status change writes an order_events history row and optionally emails the customer a stage-specific update.
- Delivery board (kanban) in admin: assign partner, tracking #, agent name/phone, expected date; quick-advance.
- Invoice PDF carries a QR code linking to live tracking.

### Invoices
- Branded A4 PDF (pdfkit): GST split (CGST/SGST), amount in words, PAID/DUE stamp, tracking QR.
- Auto-attached to confirmation email; downloadable from order page; invoice register in admin with download/email/CSV.
- GST configurable (set gst_rate = 0 for exempt feed).

### SMTP notifications
- Branded HTML emails: confirmation (+invoice), each delivery stage, invoice email, SMTP test, low-stock alert.
- Configure in Admin -> Settings -> SMTP (or env fallback). Send Test Email button + Notifications log.

### Customer CRM & more
- Customer profiles: lifetime value, order count, avg order, last order, notes, addresses.
- Coupons (percent/fixed, min order, max discount, usage limit, expiry).
- Analytics dashboard: 30-day revenue chart, pipeline counts, top products, category sales.
- CSV exports for orders & customers. Low-stock email alerts.

## Run it

    # Dev (Docker)
    docker compose up --build
    # Frontend http://localhost:3000 - API http://localhost:5000/api

    # Or manually
    cd backend && npm install
    cp .env.example .env
    npm run migrate && npm run seed
    npm run dev
    cd ../frontend && npm install && npm run dev

The migration is idempotent and safe on an existing database — it only adds new columns/tables.

## Configure (Admin -> Settings)
- Store: name, phone, email, address, URL, hours, announcement bar, WhatsApp, socials.
- Commerce: GSTIN, GST rate (0 if exempt), delivery fee, free-delivery threshold, min order qty.
- Payments: UPI ID + payee name (shown as QR at checkout).
- SMTP: host, port, user, pass + from email. Gmail -> App Password + port 465. Click Send Test Email.
- Hero slides: manage homepage banner images.

Seed defaults include a WELCOME5 coupon (5% off, min Rs 1,000).

## New API endpoints
- POST /api/coupons/validate, GET /api/coupons/active
- GET /api/track/:id?phone= (public)
- GET /api/orders/:id/tracking, POST /api/orders/:id/cancel
- Admin: /analytics, /deliveries, /orders/:id/delivery, /orders/:id/events, /orders/:id/send-invoice, /invoices, /invoices/:id/download, /export/orders.csv, /export/customers.csv, /coupons (CRUD), /notifications, /settings/test-email, /alerts/low-stock, /customers/:id, /customers/:id/notes.

## Deploy
Same Docker + Nginx + Let's Encrypt flow. Set new env vars in .env (see .env.prod.template). For single-process deploy, build the frontend and set SERVE_FRONTEND=true on the backend.

## Notes
- Authored via the GitHub API and syntax-checked; please run npm run migrate and smoke-test checkout -> payment -> delivery -> invoice before going live.
- Review the branch diff and merge petiza-pro-upgrade into master when satisfied.
