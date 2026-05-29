import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const DATA_DIR = join(process.cwd(), "data");
const CONTENT_FILE = join(DATA_DIR, "content.json");
const VERSIONS_FILE = join(DATA_DIR, "versions.json");

export type { ContentMap, ImageMeta } from "./contentTypes";
export { parseImageValue } from "./contentTypes";

import type { ContentMap } from "./contentTypes";

export interface Version {
  id: string;
  label: string;
  timestamp: string;
  content: ContentMap;
}

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

export function getContent(): ContentMap {
  ensureDataDir();
  if (!existsSync(CONTENT_FILE)) return { ...DEFAULT_CONTENT };
  try {
    const stored = JSON.parse(readFileSync(CONTENT_FILE, "utf8")) as ContentMap;
    // Stored values win, missing keys fall back to defaults.
    // This ensures new pages always have content even if content.json
    // was created before their keys were added.
    return { ...DEFAULT_CONTENT, ...stored };
  } catch {
    return { ...DEFAULT_CONTENT };
  }
}

export function saveContent(content: ContentMap): void {
  ensureDataDir();
  writeFileSync(CONTENT_FILE, JSON.stringify(content, null, 2), "utf8");
}

export function getVersions(): Version[] {
  ensureDataDir();
  if (!existsSync(VERSIONS_FILE)) return [];
  try {
    return JSON.parse(readFileSync(VERSIONS_FILE, "utf8")) as Version[];
  } catch {
    return [];
  }
}

export function createVersion(label: string, content: ContentMap): Version {
  const version: Version = {
    id: `v_${Date.now()}`,
    label,
    timestamp: new Date().toISOString(),
    content,
  };
  const versions = [version, ...getVersions()].slice(0, 30);
  writeFileSync(VERSIONS_FILE, JSON.stringify(versions, null, 2), "utf8");
  return version;
}

export function rollbackToVersion(versionId: string): boolean {
  const version = getVersions().find((v) => v.id === versionId);
  if (!version) return false;
  saveContent(version.content);
  return true;
}

const DEFAULT_CONTENT: ContentMap = {
  "hero-title": "Votre contenu, éditable en un clic",
  "hero-subtitle":
    "Activez le mode édition et modifiez n'importe quel texte directement sur la page. Sans CMS, sans rechargement.",
  "hero-cta-primary": "Commencer gratuitement",
  "hero-cta-secondary": "Voir la démo",
  "features-title": "Pourquoi choisir notre solution ?",
  "features-subtitle":
    "Tout ce dont votre équipe a besoin pour gérer le contenu.",
  "feat-1-title": "Édition instantanée",
  "feat-1-desc":
    "Cliquez, tapez, validez. Vos modifications sont visibles immédiatement sans recharger la page.",
  "feat-2-title": "Contrôle d'accès",
  "feat-2-desc":
    "Le mode édition est protégé. Seuls les administrateurs voient les contrôles d'édition.",
  "feat-3-title": "Zéro dépendance CSS",
  "feat-3-desc":
    "Compatible Tailwind et CSS vanilla. Les styles ne perturbent pas votre design.",
  "feat-4-title": "API simple",
  "feat-4-desc":
    "Une seule route POST suffit. Branchez votre DB, CMS headless ou n'importe quel backend.",
  "feat-5-title": "Historique des versions",
  "feat-5-desc":
    "Chaque publication crée un snapshot. Revenez en arrière en un clic depuis le panneau admin.",
  "feat-6-title": "App Router natif",
  "feat-6-desc":
    "Conçu pour Next.js 14+ avec App Router, Server Components et la directive use client.",
  "testimonials-title": "Ce que disent nos utilisateurs",
  "quote-1":
    "On a remplacé notre CMS en deux heures. L'éditeur est parfaitement intégré à notre workflow Next.js.",
  "quote-1-author": "— Sophie M., Lead Dev chez Startup SAS",
  "quote-2":
    "Les équipes marketing adorent pouvoir modifier les textes sans passer par un développeur.",
  "quote-2-author": "— Thomas R., CTO chez E-commerce Pro",
  "quote-3":
    "Configuration en 10 minutes, zéro bug de production. Exactement ce qu'on cherchait.",
  "quote-3-author": "— Julie D., Freelance Web",
  "cta-title": "Prêt à déployer ?",
  "cta-subtitle":
    "Rejoignez des milliers d'équipes qui font confiance à content-editor-next.",
  "cta-btn": "Démarrer l'essai gratuit",
  "footer-text": "© 2025 Acme Inc. — Tous droits réservés.",

  // ── About ──────────────────────────────────────────────────────────────
  "about-title": "Notre histoire",
  "about-subtitle":
    "Fondée en 2020, Acme est née d'une frustration simple : modifier un texte sur un site web ne devrait pas nécessiter un développeur.",
  "about-mission-title": "Notre mission",
  "about-mission-text":
    "Rendre l'édition de contenu web aussi naturelle que modifier un document. Nous construisons des outils pour les équipes qui veulent aller vite sans sacrifier la qualité.",
  "about-values-title": "Nos valeurs",
  "about-val-1-title": "Simplicité",
  "about-val-1-desc": "Un outil qui s'efface pour laisser place au contenu.",
  "about-val-2-title": "Transparence",
  "about-val-2-desc": "Open source, tarifs clairs, pas de surprise.",
  "about-val-3-title": "Performance",
  "about-val-3-desc": "Zero impact sur le bundle de production.",
  "about-team-title": "L'équipe",
  "about-member-1-name": "Alice Dupont",
  "about-member-1-role": "Co-fondatrice & CEO",
  "about-member-2-name": "Bob Martin",
  "about-member-2-role": "Co-fondateur & CTO",
  "about-member-3-name": "Clara Leroy",
  "about-member-3-role": "Head of Design",
  "about-cta": "Rejoindre l'aventure →",
  // Widget demos
  "about-stat": "500+",
  "about-color": "#3b82f6",
  "about-image": "",
  "about-list": JSON.stringify([
    "Premier avantage",
    "Deuxième avantage",
    "Troisième avantage",
  ]),
  "about-box-title": "Conteneur éditable",
  "about-box-text":
    "Clique l'icône 🎨 en haut à droite pour changer le fond et la couleur du texte de ce conteneur — ses textes restent éditables individuellement.",

  // ── Pricing ────────────────────────────────────────────────────────────
  "pricing-title": "Nos tarifs",
  "pricing-subtitle": "Simple, transparent, sans surprise.",
  "pricing-free-name": "Starter",
  "pricing-free-price": "Gratuit",
  "pricing-free-desc": "Pour les projets personnels et les prototypes.",
  "pricing-free-cta": "Commencer gratuitement",
  "pricing-pro-name": "Pro",
  "pricing-pro-price": "29€ / mois",
  "pricing-pro-desc": "Pour les équipes qui gèrent plusieurs sites.",
  "pricing-pro-cta": "Essayer 14 jours",
  "pricing-enterprise-name": "Enterprise",
  "pricing-enterprise-price": "Sur mesure",
  "pricing-enterprise-desc": "SLA, support dédié, déploiement on-premise.",
  "pricing-enterprise-cta": "Nous contacter",
  "pricing-faq-title": "Questions fréquentes",
  "pricing-faq-1-q": "Puis-je changer de plan à tout moment ?",
  "pricing-faq-1-a": "Oui, sans engagement ni frais de changement.",
  "pricing-faq-2-q": "Y a-t-il une limite au nombre de pages ?",
  "pricing-faq-2-a": "Non, toutes les pages de votre site sont couvertes.",

  // ── Contact ────────────────────────────────────────────────────────────
  "contact-title": "Contactez-nous",
  "contact-subtitle": "Notre équipe vous répond en moins de 24 heures.",
  "contact-email-label": "Email",
  "contact-email": "hello@acme.fr",
  "contact-phone-label": "Téléphone",
  "contact-phone": "+33 1 23 45 67 89",
  "contact-address-label": "Adresse",
  "contact-address": "42 Rue de la Paix, 75001 Paris",
  "contact-hours-label": "Horaires",
  "contact-hours": "Lun–Ven, 9h–18h",
  "contact-cta-title": "Envoyez-nous un message",
  "contact-cta-desc": "Décrivez votre projet et nous reviendrons vers vous rapidement.",
  "contact-cta-btn": "Envoyer →",
};
