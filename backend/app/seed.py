from __future__ import annotations

import json
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .models import AdminUser, Industry, PortfolioItem, Service, SiteSetting
from .security import hash_password, sanitize_digits

RICH_SERVICES = [
    {
        "slug": "social-media",
        "title": "Social Media Management",
        "short_description": "Account setup, strategy, content calendars, creative posting, community monitoring, KPI reporting and reputation support.",
        "hero_headline": "Build a social presence your audience recognises and trusts.",
        "hero_subtext": "Plan, create and manage useful content that reflects your brand and supports your business goals across India & UAE.",
        "full_description": "We start by understanding your business, audience and priorities. Then we build a practical plan combining clear messaging with consistent creative execution and transparent reporting.",
        "deliverables": [
            "Monthly content strategy and calendar",
            "Social account setup and business page optimisation",
            "Creative posts, captions, carousels and stories",
            "Publishing coordination and audience engagement monitoring",
            "Brand mentions, spam monitoring and reputation support",
            "KPI reporting and visual analytics for decisions",
        ],
        "whatsapp_message": "Hello Mindit, I am interested in social media management.",
        "image_url": "/images/services/social-media.jpg",
    },
    {
        "slug": "podcast",
        "title": "Podcast Production",
        "short_description": "Concept planning, studio recording, audio-video editing, episode artwork and short-form highlight clips for brands and experts.",
        "hero_headline": "Turn your expertise into conversations your audience tunes in for.",
        "hero_subtext": "Launch and grow a polished audio or video podcast for Spotify, Apple Podcasts, YouTube and social channels.",
        "full_description": "From show format and guest scripting to crisp multi-camera editing and highlight cutdowns, we handle end-to-end podcast production so you can focus on great conversations.",
        "deliverables": [
            "Podcast concept, show naming and format strategy",
            "Episode planning, talking points and guest scripting",
            "Audio and multi-camera video recording coordination",
            "Professional audio mixing, noise cleanup and editing",
            "Episode thumbnails, show notes and distribution setup",
            "Short-form vertical clips for Instagram & YouTube Shorts",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss podcast production.",
        "image_url": "/images/services/podcast.jpg",
    },
    {
        "slug": "branding",
        "title": "Branding & Identity",
        "short_description": "Brand identity systems, rebranding, positioning, messaging, brand strategy and logo design.",
        "hero_headline": "Build a brand identity people can recognise and remember.",
        "hero_subtext": "From building a brand identity from the ground up to rebranding established businesses, we shape strategy, messaging and logo design.",
        "full_description": "We work closely with founders and teams to define what sets your business apart and express it consistently across every visual and verbal touchpoint.",
        "deliverables": [
            "Brand identity development",
            "Rebranding established businesses",
            "Brand positioning and messaging",
            "Brand strategy workshops",
            "Logo design and visual usage guidelines",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss branding and identity services.",
        "image_url": "/images/services/branding.jpg",
    },
    {
        "slug": "marketing",
        "title": "Marketing Services",
        "short_description": "Integrated brand promotion, OTT ads (ZEE5, Hotstar, SonyLIV), email marketing and responsive website design.",
        "hero_headline": "Connect your business with the right audience across every channel.",
        "hero_subtext": "Combine digital visibility with high-impact OTT (ZEE5, Hotstar, SonyLIV), email, web design and integrated marketing campaigns.",
        "full_description": "When offline credibility, OTT streaming reach and online discovery work together, growth compounds. We help coordinate campaigns across modern streaming, traditional and digital media.",
        "deliverables": [
            "Integrated campaign strategy and execution",
            "OTT & Connected TV ad placement on ZEE5, Hotstar & SonyLIV",
            "Email marketing campaigns",
            "Local and regional promotion planning",
            "Modern responsive website design",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss your marketing services.",
        "image_url": "/images/services/marketing.jpg",
    },
    {
        "slug": "design",
        "title": "Creative & Print Design",
        "short_description": "Magazine layouts, book covers, campaign concepts and corporate stationery design.",
        "hero_headline": "Bring your ideas to life with thoughtful print and creative design.",
        "hero_subtext": "Editorial, print and visual design services crafted to make your brand stand out online and in print.",
        "full_description": "Whether launching a publication, refreshing business stationery or visualising a campaign concept, we craft clean, print-ready design systems.",
        "deliverables": [
            "Magazine and brochure layout design",
            "Book cover design",
            "Creative campaign concepts",
            "Business cards and stationery design",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss creative and print design services.",
        "image_url": "/images/services/design.jpg",
    },
    {
        "slug": "clinic-marketing",
        "title": "Doctors & Clinic Marketing",
        "short_description": "Ethical healthcare storytelling, patient education, clinic social presence and appointment campaigns.",
        "hero_headline": "Help the right patients discover and understand your practice.",
        "hero_subtext": "Healthcare marketing needs clarity, credibility and care. We help clinics and doctors communicate their expertise with trust.",
        "full_description": "We partner with doctors, dentists, specialists and clinics to create accurate, empathetic educational content that builds patient confidence.",
        "deliverables": [
            "Doctor and clinic profile content",
            "Patient education carousels and explainers",
            "Interview and Q&A podcast production",
            "Clinic social media management",
            "Compliant healthcare campaign support",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss marketing for my clinic.",
        "image_url": "/images/services/clinic-marketing.jpg",
    },
    {
        "slug": "election-management",
        "title": "Election Management",
        "short_description": "End-to-end political campaign strategy, voter outreach, social media war rooms, rally creatives and grassroots communication.",
        "hero_headline": "Strategic campaign management built for real voter connection.",
        "hero_subtext": "Structured election communication combining local insight, disciplined messaging, digital reach and on-ground campaign materials.",
        "full_description": "We support candidates and campaign teams with clear positioning, consistent multilingual messaging, rapid-response social media management and coordinated print & outdoor visibility.",
        "deliverables": [
            "Campaign strategy, positioning and constituency messaging",
            "Multilingual social media and WhatsApp communication management",
            "Speech points, manifesto layout and public awareness creatives",
            "Candidate branding, photography and podcast interviews",
            "Rally posters, banners, hoardings and booth-level print materials",
            "Sentiment monitoring and daily campaign reporting",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss election management services.",
        "image_url": "/images/services/election-management.jpg",
    },
    {
        "slug": "newspaper-tv-ads",
        "title": "Newspaper, TV & OTT Ads",
        "short_description": "Newspaper bookings, television commercials and targeted OTT streaming ads on ZEE5, Hotstar & SonyLIV for massive reach.",
        "hero_headline": "Command mass attention across print, TV and leading OTT platforms.",
        "hero_subtext": "Plan, design and launch high-impact advertisements across newspapers, television channels and OTT streaming apps including ZEE5, Hotstar and SonyLIV.",
        "full_description": "From print layouts and video ad scripting to publication scheduling, TV spots and geo-targeted OTT streaming campaigns on ZEE5, Hotstar and SonyLIV — we manage everything end to end so your brand reaches households on every screen.",
        "deliverables": [
            "OTT / Connected TV advertising on ZEE5, Hotstar & SonyLIV",
            "Newspaper display, jacket and classified ad design",
            "Print media planning, sizing and publication booking coordination",
            "Television & OTT ad concept, scripting and production coordination",
            "Regional & local TV channel spot scheduling",
            "Consistent brand alignment across print, TV, OTT and digital",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss newspaper, TV and OTT ads (ZEE5, Hotstar, SonyLIV).",
        "image_url": "/images/services/newspaper-tv-ads.jpg",
    },
    {
        "slug": "printing",
        "title": "Printing — Start to End",
        "short_description": "Complete printing solutions from concept and prepress design to paper selection, production and final delivery.",
        "hero_headline": "From first idea to finished print — handled end to end.",
        "hero_subtext": "Reliable, high-quality commercial and corporate printing managed completely from design artwork through finishing and delivery.",
        "full_description": "No juggling multiple designers and vendors. We manage artwork preparation, paper stock guidance, color proofing, offset/digital production, finishing and timely dispatch under one roof.",
        "deliverables": [
            "Print-ready artwork, layout and prepress proofing",
            "Business cards, letterheads, envelopes and corporate stationery",
            "Brochures, flyers, catalogues, magazines and books",
            "Packaging boxes, labels, stickers and product inserts",
            "Flex banners, standees, hoardings and event signage",
            "Finishing options (lamination, foiling, embossing) and final delivery",
        ],
        "whatsapp_message": "Hello Mindit, I would like to discuss start-to-end printing services.",
        "image_url": "/images/services/printing.jpg",
    },
]

RICH_INDUSTRIES = [
    {
        "slug": "doctors-clinics",
        "title": "Doctors & Clinics",
        "description": "Trust-first patient education, doctor podcasts, and ethical digital presence for practices in India & UAE.",
        "image_url": "/images/industries/doctors-clinics.jpg",
        "target_service_slug": "clinic-marketing",
    },
    {
        "slug": "uae-businesses",
        "title": "UAE Businesses",
        "description": "High-trust branding, integrated campaigns and culturally tuned content for competitive UAE markets.",
        "image_url": "/images/industries/uae-businesses.jpg",
        "target_service_slug": "marketing",
    },
    {
        "slug": "restaurants-fb",
        "title": "Restaurants & F&B",
        "description": "Consistent social storytelling, launch campaigns and print menus that drive footfall.",
        "image_url": "/images/industries/restaurants-fb.jpg",
        "target_service_slug": "social-media",
    },
    {
        "slug": "corporate-smes",
        "title": "Corporate & SMEs",
        "description": "End-to-end brand identity, print collateral and lead-focused marketing services.",
        "image_url": "/images/industries/corporate-smes.jpg",
        "target_service_slug": "branding",
    },
]

DEFAULT_PORTFOLIO = [
    {
        "title": "Healthcare Social Campaign",
        "category": "Healthcare",
        "client_name": "Sample Clinic",
        "image_url": "/images/portfolio/healthcare-campaign.jpg",
        "description": "Sample portfolio item — replace in Admin with approved Mindit client work.",
    },
    {
        "title": "UAE Business Brand Content",
        "category": "Branding",
        "client_name": "Sample UAE Brand",
        "image_url": "/images/portfolio/uae-branding.jpg",
        "description": "Sample portfolio item — replace in Admin with approved Mindit client work.",
    },
    {
        "title": "Restaurant Reels & Content",
        "category": "Food & Beverage",
        "client_name": "Sample Hospitality Group",
        "image_url": "/images/portfolio/restaurant-reels.jpg",
        "description": "Sample portfolio item — replace in Admin with approved Mindit client work.",
    },
    {
        "title": "Fitness Video Production",
        "category": "Video",
        "client_name": "Sample Fitness Studio",
        "image_url": "/images/portfolio/fitness-video.jpg",
        "description": "Sample portfolio item — replace in Admin with approved Mindit client work.",
    },
]


def _load_legacy_json() -> dict:
    p = Path(settings.seed_json_path)
    if p.exists():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def seed_database(db: Session) -> None:
    legacy = _load_legacy_json()

    # 1. Site settings (singleton row id=1)
    site = db.get(SiteSetting, 1)
    if not site:
        wa = sanitize_digits(settings.whatsapp_number) or sanitize_digits(legacy.get("whatsappNumber", "918625081924"))
        site = SiteSetting(
            id=1,
            brand=legacy.get("brand", "Mindit Sanvad"),
            tagline=legacy.get("tagline", "Explore your Business with Us!"),
            whatsapp_number=wa,
            email=legacy.get("email", "minditsanvad@gmail.com"),
            phone_primary=legacy.get("phonePrimary", "+91 8625081924"),
            phone_secondary=legacy.get("phoneSecondary", "+91 9881129239"),
            website=legacy.get("website", "minditsanvad.com"),
            hero_eyebrow="Digital marketing · India & UAE",
            hero_title=legacy.get("heroTitle", "Explore Your Business with Us!"),
            hero_text=legacy.get(
                "heroText",
                "We connect your business with the digital world through social media, branding, marketing and creative design services.",
            ),
            hero_image=legacy.get("heroImage", "/images/hero.jpg"),
            stat_one_value="300+",
            stat_one_label="Campaigns",
            stat_two_value="150+",
            stat_two_label="Happy clients",
            stat_three_value="India & UAE",
            stat_three_label="Serving businesses",
            about_text=legacy.get(
                "aboutText",
                "Mindit Sanvad helps businesses explore opportunities in the digital world through social media, branding, marketing and creative design.",
            ),
            service_note=legacy.get(
                "serviceNote",
                "Facebook apps development and social platform integrations are mentioned in the original brochure; confirm current availability before promoting these as active services.",
            ),
            stats_disclaimer="",
        )
        db.add(site)

    # 2. Services (only seed when table is empty)
    existing_service = db.scalar(select(Service.id).limit(1))
    if not existing_service:
        for idx, item in enumerate(RICH_SERVICES):
            db.add(Service(**item, sort_order=idx, is_active=True))

    # 3. Industries
    existing_industry = db.scalar(select(Industry.id).limit(1))
    if not existing_industry:
        for idx, item in enumerate(RICH_INDUSTRIES):
            db.add(Industry(**item, sort_order=idx, is_active=True))

    # 4. Portfolio
    existing_portfolio = db.scalar(select(PortfolioItem.id).limit(1))
    if not existing_portfolio:
        legacy_port = legacy.get("portfolio") or []
        source_items = DEFAULT_PORTFOLIO
        if legacy_port:
            merged = []
            for p in legacy_port:
                merged.append(
                    {
                        "title": p.get("title", "Portfolio Project"),
                        "category": p.get("category", "General"),
                        "client_name": p.get("client_name", "Sample Client"),
                        "image_url": p.get("image", ""),
                        "description": p.get(
                            "description",
                            "Sample portfolio placeholder — replace with approved Mindit client work.",
                        ),
                    }
                )
            source_items = merged
        for idx, item in enumerate(source_items):
            db.add(PortfolioItem(**item, sort_order=idx, is_active=True))

    # 5. Admin user
    admin = db.scalar(select(AdminUser).where(AdminUser.username == settings.admin_username))
    if not admin:
        db.add(AdminUser(username=settings.admin_username, password_hash=hash_password(settings.admin_password)))

    db.commit()
