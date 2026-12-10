# The Welcome Co. – Website + Admin Panel

A React (Vite) + Node.js (Express) + MongoDB (Mongoose) website that follows the
"The Welcome Company Home page" design: header, hero, product cards, custom branding,
amenity pouches, "Who We Serve", About, client logos, enquiry form and footer.

```
welcome-co/
├── server/          Express API + Mongoose models + seed script
│   └── src/
│       ├── index.js           App entry (Express + MongoDB connection)
│       ├── seed.js            Creates the admin user and starter content
│       ├── models/            Product, Client, Enquiry, Admin
│       ├── middleware/auth.js JWT guard for admin routes
│       └── routes/            auth.js, public.js, admin.js
└── client/          React (Vite) app
    └── src/
        ├── pages/HomePage.jsx       Public homepage (all sections)
        ├── components/              Header, Footer, Logo
        ├── admin/                   Admin panel (login, dashboard, CRUD, enquiries)
        ├── api.js                   Fetch helper + token storage
        └── styles.css               Design tokens + all styles
```

## 1. Prerequisites

- Node.js 18+ (20 recommended)
- MongoDB 6+ running locally, **or** a free MongoDB Atlas cluster

## 2. Configure the server

```bash
cd server
cp .env.example .env
```

Edit `.env`:

| Variable | Purpose |
|---|---|
| `MONGO_URI` | e.g. `mongodb://127.0.0.1:27017/welcome_co` or your Atlas connection string |
| `JWT_SECRET` | Random secret of at least 32 characters used to sign admin sessions |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Credentials for the first admin account; use a unique password of at least 12 characters |
| `CLIENT_ORIGIN` | Website URL, e.g. `http://localhost:5173` |

## 3. Install and run

Open two terminals.

```bash
# Terminal 1 – API
cd server
npm install
npm run seed     # creates admin + 7 products + 10 client brands (run once)
npm run dev      # http://localhost:5000
```

```bash
# Terminal 2 – Website
cd client
npm install
npm run dev      # http://localhost:5173
```

The Vite dev server proxies `/api` to the Express server, so no CORS setup is needed in development.

- Website: http://localhost:5173
- Admin panel: http://localhost:5173/admin/login

## 4. Admin panel

| Section | What you can do |
|---|---|
| **Dashboard** | Counts of products, clients, enquiries and new enquiries |
| **Products** | Add / edit / delete products, set category, description, image URL, sort order, featured, visibility |
| **Clients** | Add / edit / delete client brands with logo URL, sort order, visibility |
| **Website Content** | Edit homepage text, header/footer branding, section images, buttons, contact details, and social links |
| **Account** | Change the admin login email and password. If you forget the password, set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `server/.env` and run `npm run set-admin` inside `server` |
| **Enquiries** | View every "Send Us an Enquiry" message, change status (new / contacted / closed), reply on WhatsApp, delete |

Products in the **Amenity Pouch** category appear in the pouch section of the homepage;
the other categories populate the product cards. For products, clients, and website content, paste an image URL or upload a JPG, PNG, or WebP image (up to 5 MB). Uploaded files are stored under `server/uploads` and served by the API; use persistent storage for this directory in production.

> Keep `.env` private and never commit it. The seed script will not create an admin unless credentials are configured, and it does not change the password of an existing admin.

## 5. API reference

Public:

| Method | Route | Description |
|---|---|---|
| GET | `/api/products` | Active products (optional `?category=`) |
| GET | `/api/clients` | Visible client brands |
| GET | `/api/site-content` | Homepage copy and branding |
| POST | `/api/enquiries` | Submit an enquiry `{ name, email, phone, business?, message }` |

Admin (requires `Authorization: Bearer <token>`):

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/login` | Returns a JWT `{ email, password }` |
| GET/POST | `/api/admin/products` | List / create products |
| PUT/DELETE | `/api/admin/products/:id` | Update / delete a product |
| GET/POST | `/api/admin/clients` | List / create clients |
| PUT/DELETE | `/api/admin/clients/:id` | Update / delete a client |
| GET/PUT | `/api/admin/site-content` | Read / update homepage content |
| POST | `/api/admin/media` | Upload a JPG, PNG, or WebP image (multipart field `image`, max 5 MB) |
| GET | `/api/admin/enquiries?status=` | List enquiries |
| PATCH/DELETE | `/api/admin/enquiries/:id` | Change status / delete |
| GET | `/api/admin/stats` | Dashboard counts |

## 6. Production build

```bash
cd client && npm run build      # outputs client/dist
```

Serve `client/dist` from any static host, or let Express serve it. Point the site at the API
by setting up a reverse proxy so `/api` reaches the Express server, and set `CLIENT_ORIGIN`
to your domain. Run the API with `npm start` under a process manager (PM2, systemd, Docker).

## Notes

- Homepage content uses bundled text and images until an admin saves custom values. Uploaded files
  are stored locally; back up `server/uploads` and mount it on persistent storage when deploying.
