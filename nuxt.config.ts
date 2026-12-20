import pkg from './package.json' with { type: 'json' }

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/icon/module', '@nuxt/image', '@nuxt/content'],
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      titleTemplate: '%s · Backup Manager',
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
      ]
    }
  },
  // Auto-import de la couche d'accès à l'API (app/services)
  imports: { dirs: ['services'] },
  // Configuration serveur uniquement. Chaque clé est surchargée par la variable
  // d'environnement NUXT_<CLE_EN_SNAKE_CASE> (lue depuis .env), ex. dataDir -> NUXT_DATA_DIR
  runtimeConfig: {
    // Racine du stockage (base SQLite dans db/, fichiers dans data/). Vide = <HOME>/.config/backup-manager
    dataDir: '',
    // Dossier des migrations Drizzle (à embarquer tel quel dans l'image de production)
    migrationsFolder: './server/database/migrations',
    // Clé API Anthropic (NUXT_ANTHROPIC_API_KEY) pour la suggestion de cron en langage naturel
    anthropicApiKey: '',
    // Modèle utilisé pour cette suggestion (NUXT_ANTHROPIC_MODEL)
    anthropicModel: 'claude-opus-5-5',
    // Racine du sélecteur de dossier : le serveur ne permet pas de naviguer au-dessus
    browseRoot: '/',
    public: {
      // Version de l'application, source de vérité : package.json (format vA.B.C)
      appVersion: pkg.version
    }
  },
  // Guides d'aide (content/) : stockage SQLite via le module natif node:sqlite (aucune dépendance native)
  content: { experimental: { sqliteConnector: 'native' } },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true }
})
