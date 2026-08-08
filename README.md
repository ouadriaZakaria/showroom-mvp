# AutoDeal Manager

Build a car showroom management web app (MVP) for the Algerian market.

STACK

- Monorepo (pnpm workspaces)

- Backend: Express + TypeScript, PostgreSQL, Drizzle ORM

- Frontend: React + Vite + TypeScript, Tailwind CSS

- Auth: session/JWT-based, role-based access (admin, sales_agent, accountant)

- i18n: French and Arabic (RTL layout switch), currency formatted as DZD

CORE ENTITIES

- Vehicle: VIN, make, model, year, color, options[], cost_price, sale_price,

  status (in_stock | reserved | sold | delivered), photos[], created_at

- Client: name, phone, source, notes

- Deal: links vehicle + client, stage (quote | deposit | contract | paid | delivered),

  agreed_price, deposits (array of amount/date/method), created_by (user)

- Document: type (devis | bon_de_commande | contrat | recu_acompte | facture),

  linked deal_id, generated PDF, includes VAT-on-margin calculation for used vehicles

- User: name, role, showroom_id

CORE SCREENS

1. Inventory list/grid (filter by status, make, model, price range) + vehicle detail page

2. Add/edit vehicle form (with photo upload)

3. Client list + client detail (deal history)

4. Deal pipeline view (kanban by stage: quote → deposit → contract → paid → delivered)

5. Deal detail page: record deposits, generate documents, change stage

6. Dashboard: stock value, deals by stage, sales this week/month

7. Login + role-based navigation (accountant sees read-only deal/payment data)

RULES

- A vehicle can only be "reserved" if linked to an active deal; releasing/cancelling a deal returns it to "in_stock"

- Deposits accumulate against a deal; deal only moves to "paid" when sum(deposits) >= agreed_price

- Document generation (PDF) pulls live data from the linked deal/vehicle/client — no manual retyping

- VAT-on-margin calc: tax base = sale_price − cost_price (not full sale_price) for used-vehicle invoices

DESIGN

- Clean, dense data tables over decorative UI — this is a daily-use tool for sales staff, not a marketing site

- Mobile-responsive (sales agents may use tablets on the showroom floor)

- Arabic RTL toggle must mirror layout, not just flip text direction

Do NOT build: import/container tracking, multi-branch support, payment gateway integration,

public-facing listing pages, WhatsApp automation. Keep this strictly to the MVP scope above.

use the style and the design of https://lovable.dev/projects/e95d66b1-891b-487b-954a-450f5e54f0bf this project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8c6f0e63-9a0d-4113-8119-258fb252dbd8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
