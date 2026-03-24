# LUMINA — Cybersecurity SaaS

Scanner de vulnérabilités · Monitoring temps réel · Rapports PDF

---

## Stack
- **Next.js 14** (App Router)
- **NextAuth v4** (Google OAuth)
- **Prisma** + SQLite (dev) / PostgreSQL (prod)
- **Framer Motion** + **GSAP** + **tsParticles**
- **jsPDF** (rapports automatiques)
- **Recharts** (graphiques dashboard)

---

## Installation locale

```bash
# 1. Cloner le projet
git clone ... && cd lumina-app

# 2. Installer les dépendances
npm install

# 3. Configurer les variables d'environnement
cp .env.local .env.local
# → Éditez .env.local avec vos clés

# 4. Initialiser la base de données
npx prisma db push

# 5. Lancer en développement
npm run dev
```

Ouvrir → http://localhost:3000

---

## Configuration Google OAuth

1. Aller sur https://console.cloud.google.com/
2. Créer un projet → APIs & Services → Credentials
3. Créer des identifiants OAuth 2.0
4. Authorized redirect URIs :
   - `http://localhost:3000/api/auth/callback/google` (dev)
   - `https://votre-domaine.com/api/auth/callback/google` (prod)
5. Copier Client ID et Client Secret dans `.env.local`

---

## Variables d'environnement

```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=           # openssl rand -base64 32
GOOGLE_CLIENT_ID=          # Google Cloud Console
GOOGLE_CLIENT_SECRET=      # Google Cloud Console
DATABASE_URL="file:./dev.db"
```

---

## Déploiement Vercel (recommandé)

```bash
npm install -g vercel
vercel

# Variables d'environnement à ajouter sur Vercel :
# NEXTAUTH_URL=https://votre-domaine.vercel.app
# NEXTAUTH_SECRET=...
# GOOGLE_CLIENT_ID=...
# GOOGLE_CLIENT_SECRET=...
# DATABASE_URL=postgresql://... (Neon, Supabase ou PlanetScale)
```

### Base de données PostgreSQL gratuite
- **Neon** → https://neon.tech (recommandé pour Vercel)
- **Supabase** → https://supabase.com
- **PlanetScale** → https://planetscale.com

```bash
# Après avoir changé DATABASE_URL vers PostgreSQL
npx prisma migrate deploy
```

---

## Architecture

```
lumina-app/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Landing page (public)
│   │   ├── dashboard/page.tsx    # Dashboard (authentifié)
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/   # Google OAuth
│   │   │   ├── scan/route.ts         # POST → lance un scan
│   │   │   ├── scans/route.ts        # GET → liste les scans
│   │   │   ├── scans/[id]/route.ts   # GET → détail d'un scan
│   │   │   └── report/[id]/route.ts  # GET → génère le PDF
│   │   └── globals.css
│   └── lib/
│       ├── scanner.ts    # Moteur de scan (SSL, headers, DNS, CVE)
│       ├── pdf.ts        # Générateur de rapport PDF
│       ├── auth.ts       # Config NextAuth
│       └── db.ts         # Client Prisma
└── prisma/
    └── schema.prisma     # Schéma BDD (User, Scan, Vulnerability)
```

---

## Ce que Lumina scanne

| Catégorie | Vérifications |
|-----------|---------------|
| **SSL/TLS** | Certificat valide, HTTPS forcé, protocole |
| **HTTP Headers** | HSTS, CSP, X-Frame-Options, CORS, Cookies |
| **DNS** | SPF, DMARC, DKIM, résolution |
| **Information Disclosure** | Version serveur, X-Powered-By, stack |
| **Cookies** | HttpOnly, Secure, SameSite |
| **Caching** | Cache-Control sur ressources sensibles |

---

## Prochaines étapes (roadmap)

- [ ] Port scanning (via WebSockets)
- [ ] Monitoring continu (cron jobs)
- [ ] Alertes email/Slack
- [ ] API publique avec clé
- [ ] Intégration VirusTotal / Shodan
- [ ] Scan de sous-domaines
