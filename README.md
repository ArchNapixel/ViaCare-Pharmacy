# ViaCare Pharmacy

Point of Sale (POS), Inventory Management, and Expiry Tracking system for **ViaCare Pharmacy**.

## Tech Stack

- **Framework:** Next.js (App Router) + React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL
- **Package Manager:** pnpm

## Planned Modules

> Base scaffold only — features are not implemented yet.

- **POS (Point of Sale):** Fast checkout, cart, receipts, and daily sales tracking
- **Inventory Management:** Product catalog, batch/lot stock levels, and low-stock alerts
- **Expiry Tracking:** Batch expiration dates, near-expiry warnings, and FEFO (First Expired, First Out) support

## Project Structure

```text
src/
├── app/          # Next.js App Router pages, layouts, and route handlers
├── components/   # Reusable UI components
├── db/           # Database connection, schema, and migrations
├── lib/          # Shared utilities and business helpers
└── types/        # Shared TypeScript types
```

## Getting Started

1. Copy `.env.example` to `.env.local` and configure `DATABASE_URL`:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Run the development server:
   ```bash
   pnpm dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.
