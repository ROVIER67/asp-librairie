# ReussirTonExamenMax

Plateforme web/mobile (PWA) d'aide à la réussite aux examens officiels camerounais
(BEPC, Probatoire, Baccalauréat) et aux concours (ENAM, Polytechnique, Médecine, ENS) :
QCM, examens chronométrés, corrections détaillées, suivi de progression,
passes payants via Mobile Money (Orange Money / MTN MoMo).

## Démarrage rapide (mode démo, sans base de données)

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # tests unitaires
```

Stack : Next.js 16 (App Router, PWA) · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL) · Mobile Money via agrégateur.

## Documentation
1. [Architecture & stack technique](docs/01-architecture.md)
2. [Modèle de données](docs/02-modele-donnees.md) : SQL dans [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
3. [Code du MVP : lancement, API, paiement Mobile Money, vraies données](docs/03-code-mvp.md)

---
© African Scientific Publisher. Tous droits réservés.
