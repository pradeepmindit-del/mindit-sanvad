# Mindit full website + image/content admin

A ready-to-run Node.js website for Mindit Sanvad — “Explore your Business with Us!”, aimed at India and UAE.

## Features
- Responsive homepage with photography, service cards, industry images, portfolio gallery and contact form.
- Dedicated landing pages: social media, reels/video, advertising, clinic marketing and content creation.
- About and portfolio pages.
- WhatsApp click-to-chat with prefilled enquiry messages.
- Admin dashboard at `/admin` to edit hero copy, WhatsApp number, email, service images, industry images and portfolio items.
- Upload JPG, PNG, WEBP or GIF images (max 8 MB). Uploaded images are stored in `/uploads` and settings in `/data/site.json`.

## Run locally
1. Install Node.js 18 or newer.
2. Open a terminal in this folder and run `npm install`.
3. Set environment variables (see `.env.example`). At minimum set a strong `ADMIN_PASSWORD` and `SESSION_SECRET`.
4. Run `npm start`.
5. Visit `http://localhost:3000` and admin at `http://localhost:3000/admin`.

For quick local testing only, the server has a default admin password `change-this-password`. **Change it before exposing the website to the internet.**

## Configure WhatsApp
In Admin, enter the WhatsApp number with country code and digits only. Examples: India `91` + mobile number; UAE `971` + mobile number. Do not add plus signs, spaces or hyphens. Save changes. The site uses `https://wa.me/` click-to-chat; it does not send messages automatically.

## Change images
1. Open `/admin` and log in.
2. In Hero, Services, Industries or Portfolio, upload a new image or paste an image URL.
3. Click **Save all website changes**.
4. Refresh the public website.

Use your own licensed images and client-approved work. Current stock images are sample visuals only. The stats shown on the homepage are marked as placeholders and must be replaced with verified agency figures before launch.

## Deployment notes
- Deploy on a Node.js host (VPS, Render, Railway, etc.) with persistent disk storage for `/uploads` and `/data`.
- Set `NODE_ENV=production`, `ADMIN_PASSWORD`, `SESSION_SECRET` and `PORT` in hosting environment.
- Put HTTPS in front of the app. For production, use a persistent session store (for example Redis) rather than Express's in-memory session store.
- Back up `/data/site.json` and `/uploads`.
- Connect a proper CRM endpoint if form submissions must be saved. Current contact forms open WhatsApp and are not stored server-side.
- Add consent-compliant analytics and privacy/terms pages before advertising campaigns.

## Business details from the supplied brochure
- Brand: Mindit Sanvad
- Tagline: Explore your Business with Us!
- Email: minditsanvad@gmail.com
- Website: minditsanvad.com
- WhatsApp: +91 8625081924
- Additional phone: +91 9881129239

The updated catalogue includes social media management, branding and identity, marketing services, creative/print design, content marketing, video and digital advertising. The original brochure also mentions Facebook apps development; confirm current availability before advertising it.
