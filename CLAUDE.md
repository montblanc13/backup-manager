# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commandes

Gestionnaire de paquets : **npm**. Aucun linter ni framework de tests n'est encore configuré.

```bash
npm install        # installe les dépendances (lance aussi `nuxt prepare`)
npm run dev        # serveur de développement
npm run build      # build de production
npm run preview    # prévisualise le build
npm run db:generate  # génère une migration Drizzle après modif de server/database/schema.ts
npm run typecheck    # vérification des types (nuxt typecheck)
```

## Structure

Nuxt 4 : le code applicatif est dans `app/`, le serveur Nitro dans `server/`, le code commun client/serveur dans `shared/` (alias `#shared`). `app.vue` enveloppe l'application dans `<UApp>` (requis par Nuxt UI) et `<NuxtLayout>`.

Flux d'une requête, par couche (chaque couche n'appelle que celle du dessous) :

- **Interface** : `app/pages` et `app/components` (affichage seulement) → `app/services/backupApi.ts` (client HTTP, auto-importé via `imports.dirs`) ; formatage dans `app/utils/format.ts`.
- **Coquille et thèmes** : `app/layouts/default.vue` (lien d'évitement, colonne gauche `AppSidebar.vue` repliable (état dans `useSidebar.ts`, cookie `sidebar-collapsed`) dont le contenu `SidebarContent.vue` regroupe marque, navigation, guides, `ThemeSwitcher.vue`, `ColorModeSwitcher.vue` et la version ; sous md, `AppMobileBar.vue` ouvre ce même contenu dans un tiroir ; contenu principal dans `UContainer` sur toute la hauteur). Les pages commencent par `PageHeader.vue` (retour, icône, titre, badge, actions ; bandeau `.page-header` dans `main.css`) et fixent leur titre d'onglet via `useSeoMeta`. Logo : `AppLogo.vue` (couleurs du thème), même dessin que `public/favicon.svg` ; après modification, régénérer `favicon.ico` et `apple-touch-icon.png`. Planification affichée par `CronExpression.vue` (`describeCron` dans `shared/utils/cron.ts` : null si l'expression n'est pas traduisible sûrement). Liste des thèmes à UN seul endroit : `app/utils/themes.ts` (`APP_THEMES` : id, label, couleur `primary`, palette `neutral`, rayon, nuance primaire clair/sombre, pastille). Pour ajouter un thème : ajouter une entrée à `APP_THEMES` (palettes Tailwind existantes), vérifier le contraste en clair et en sombre, citer-le dans `content/help/themes.md`. Logique dans `app/composables/useAppTheme.ts` (thème persisté par cookie `app-theme`, appliqué par `app/plugins/theme.ts` avant le rendu SSR via `useAppConfig().ui.colors` + `useHead` pour `--ui-radius`/`--ui-primary` ; mode clair/sombre/système via `useColorMode`, anti-flash fourni par Nuxt UI). Les composants de sélection ne font que de l'affichage. Styles globaux dans `app/assets/css/main.css` (nuances 700 des couleurs sémantiques en clair, focus visibles, `prefers-reduced-motion`, typographie `.guide-prose` des guides, sans plugin typography). `useAutoRefresh` expose `refreshing` pour `RefreshIndicator.vue`.
- **API** : `server/api/**` (routes fines : validation zod + appel de service ; erreurs métier → HTTP via `server/utils/http.ts`).
- **Services** : `server/services/` — `taskService` (CRUD + planification), `backupService` (exécution, verrou anti-doublon par tâche, historique), `backupRunner` (crée une archive `.tar.gz` horodatée `<slug-du-nom>-AAAAMMJJ-HHMMSS.tar.gz` dans la destination, via `tar` en JS pur ; écrite en `.partial` puis renommée ; exclusions glob via picomatch ; `taskSlug` exporté), `retentionService` (rétention, voir ci-dessous), `scheduler` (crons `croner`, prochaine exécution).
- **Rétention (rolling files)** : colonnes nullables `retention_max_files` / `retention_max_bytes` (octets) sur `tasks` ; null = illimité (rien n'est purgé). Si les deux sont renseignées, les deux s'appliquent (on purge tant que l'une est dépassée). Appliquée par `backupService` après un backup RÉUSSI via `retentionService.applyRetention` ; la sélection est la fonction pure `selectArchivesToDelete`. Périmètre strict : seuls les fichiers réguliers nommés `<slug>-AAAAMMJJ-HHMMSS.tar.gz` (ou `.tar.gz.gpg`) de CETTE tâche (regex ancrée ; `.partial` et autres fichiers ignorés ; pas de collision entre slugs préfixes ; deux tâches au même slug sur une destination partagée se purgent mutuellement), du plus ancien au plus récent (horodatage du nom, puis mtime). L'archive qui vient d'être créée n'est jamais supprimée, même si elle dépasse seule la limite de volume. Une erreur de purge ne fait pas échouer le backup : elle est consignée dans `executions.retention_warning` (+ `archives_purged`, `bytes_purged`) et affichée sur `executions/[id].vue`. Unités saisies dans `TaskForm.vue` : M = 1024² o, G = 1024³ o (conversion dans `shared/utils/retention.ts`).
- **Chiffrement GPG** : `openpgp` (JS pur, en flux). Clés publiques dans la table `encryption_keys` (`encryptionKeyRepository`, `encryptionKeyService`, API `/api/encryption-keys`, page `/encryption`) ; `tasks.encrypted` active le chiffrement, pour TOUTES les clés enregistrées. `backupRunner` charge les clés avant toute écriture puis passe le flux tar à `archiveEncryption.writeEncrypted` (archive `.tar.gz.gpg`, jamais de version en clair sur le disque). Une clé inutilisable fait échouer la sauvegarde, jamais de repli en clair. Les clés privées sont refusées (navigateur et serveur). La dernière clé n'est pas supprimable tant qu'une tâche chiffrée existe.
- **Suggestion de cron par IA** : `POST /api/cron/suggest` → `server/services/cronSuggestionService.ts` (SDK `@anthropic-ai/sdk`, sortie structurée JSON, revalidation de l'expression avec `croner`, repli serveur `fallbacks: 'default'`). Déclenchée à la sortie du champ de description dans `TaskForm.vue` ; la proposition n'est jamais appliquée sans clic sur « Utiliser ». Clé : `NUXT_ANTHROPIC_API_KEY` (sans clé → 503, fonction désactivée) ; modèle : `NUXT_ANTHROPIC_MODEL` (défaut `claude-opus-5-5`).
- **Sélecteur de dossier** : `GET /api/fs/directories` (`directoryService`, navigation limitée à `NUXT_BROWSE_ROOT`) ↔ `FolderPicker.vue`. L'application n'a pas d'authentification : restreindre cette racine hors usage local.
- **Fichiers embarqués** : le runner transmet par lots (5000) les fichiers effectivement archivés à `backupService`, qui les stocke dans la table `execution_files` (`executionFileRepository`) ; supprimés si l'exécution échoue. Exposés paginés et filtrables par `GET /api/executions/:id/files`, affichés dans `app/pages/executions/[id].vue`. Les colonnes `files_copied` / `bytes_copied` / `files_skipped` désignent désormais : fichiers archivés / volume non compressé / éléments exclus.
- **Repositories** : `server/repositories/` — seul endroit qui écrit du SQL (Drizzle). Schéma dans `server/database/schema.ts`, connexion + application des migrations au premier accès dans `server/database/connection.ts`. Après toute modification du schéma : `npm run db:generate`, puis relire/versionner le SQL généré dans `server/database/migrations/` (la migration `init` est volontairement en `IF NOT EXISTS` pour les bases créées avant Drizzle).
- **Démarrage** : `server/plugins/scheduler.ts` marque les exécutions restées « running » comme échouées, puis planifie toutes les tâches actives.
- **Aide / guides (Nuxt Content)** : `content/help/*.md` (français, frontmatter `title`, `description`, `order`, `label` court et `icon` lucide) → collection `help` déclarée dans `content.config.ts` → composable `app/composables/useHelpGuides.ts` (seul endroit qui appelle `queryCollection`) → pages `app/pages/help/index.vue` (liste) et `help/[...slug].vue` (`ContentRenderer`). La colonne gauche (`SidebarContent.vue`) liste les guides (icône + `label`). Pour ajouter un guide : créer un fichier markdown dans `content/help/` avec `order`, `label` et `icon`. Le stockage SQLite de Content utilise le connecteur `native` (`node:sqlite`, `content.experimental.sqliteConnector` dans `nuxt.config.ts`).
- **Contrat partagé** : `shared/types/backup.ts` (types) et `shared/schemas/task.ts` (schéma zod, utilisé par le formulaire ET l'API).

## Versionnement

La version `vA.B.C` de `package.json` est incrémentée à chaque itération (A majeur, B mineur/fonctionnalité, C patch), affichée en bas de la colonne gauche (`SidebarContent.vue`, via `runtimeConfig.public.appVersion`). Mettre aussi à jour la version racine de `package-lock.json`.

## Dépendances et audit

`package.json` contient des `overrides` (`zod`, `minimatch` dans `@nuxt/content`, `minimatch` dans `readdir-glob`, `tar` dans `@mapbox/node-pre-gyp`) pour corriger des CVE transitives sans mise à jour amont disponible. Après une montée de version de `@nuxt/content`, vérifier si ces overrides sont encore nécessaires (`npm audit`), les retirer sinon, et contrôler `npm run build` + les pages `/help`. La CI (`.github/workflows/security.yml`) bloque à partir de « moderate ».

## Configuration

Toute la config passe par `runtimeConfig` (`nuxt.config.ts`), surchargée par des variables `NUXT_<CLE_EN_SNAKE_CASE>` lues depuis `.env` (git-ignoré ; modèle : `.env.example`). Exemple : `dataDir` → `NUXT_DATA_DIR`. Ajouter toute nouvelle option de cette façon, jamais via `process.env` direct.

## Stack technique

- **Nuxt** (dernière version) — framework principal
- **Nuxt UI** (`@nuxt/ui`) — composants d'interface
- **Nuxt Icon** (`@nuxt/icon`) — icônes
- **Nuxt Img** (`@nuxt/image`) — images
- **Nuxt Content** (`@nuxt/content`) — guides d'aide en markdown (`content/`), base SQLite interne via `node:sqlite`
- **SQLite** — base embarquée via le module natif `node:sqlite` de Node (aucune dépendance native)
- **Drizzle ORM** (`drizzle-orm` 1.0 RC, driver `drizzle-orm/node-sqlite`, synchrone) + `drizzle-kit`, toujours à la même version exacte (un `^` sur une RC installe des versions intermédiaires), pour les migrations

Pour toute question d'API sur ces modules, consulter la documentation à jour (versions récentes) plutôt que de se fier à la mémoire.

## Règles de codage

- **Séparation en couches** : ne pas mélanger présentation, logique métier et accès aux données. Les composants/pages ne font que de l'affichage et délèguent aux composables/services ; l'accès aux données (API, serveur) est isolé dans sa propre couche.
- **Principes SOLID** à respecter (responsabilité unique, dépendances vers des abstractions, etc.).
- **Code en anglais** : noms de variables, fonctions, fichiers, types, composants.
- **Commentaires en français**.

## Docker

`Dockerfile` (multi-stage, Node 26, utilisateur non-root) et `compose.yaml` (conteneur `backup-manager`) : `docker compose up --build` expose l'app sur 127.0.0.1 uniquement, port hôte réglable via `PORT` (variable ou `.env`, défaut 9090) ; le port interne reste 3000. Les migrations SQL sont copiées dans l'image vers `/app/migrations` (`NUXT_MIGRATIONS_FOLDER`). Le stockage est `<HOME>/.config/backup-manager/{db,data}` (`server/utils/appPaths.ts`, `os.homedir()`, identique Linux/macOS/Windows ; racine surchargeable par `NUXT_DATA_DIR`) ; compose fixe `NUXT_DATA_DIR=${HOME}/.config/backup-manager` car le HOME du conteneur n'est pas celui de l'hôte. Le HOME de l'hôte est monté **à l'identique** (`${HOME}:${HOME}`) : les chemins des tâches et `NUXT_BROWSE_ROOT` du `.env` valent tels quels en Docker comme en dev ; **Windows** : `compose.windows.yaml` (à ajouter via `-f` ou `COMPOSE_FILE=compose.yaml;compose.windows.yaml`) remplace (`!override`) les volumes par `${USERPROFILE}:/host-home` et fixe `NUXT_DATA_DIR=/host-home/.config/backup-manager` et `NUXT_BROWSE_ROOT=/host-home`, car le « : » de `C:/Users/...` casse `${HOME}:${HOME}` ; `compose.yaml` reste réservé à Linux/macOS ; d'autres dossiers se montent au même chemin via `compose.override.yaml` (local, git-ignoré ; modèle `compose.override.example.yaml`) — indispensable pour la cible d'un lien symbolique du HOME qui sort du HOME (cassé sinon dans le conteneur ; `backupRunner` l'explique dans son message d'erreur).
