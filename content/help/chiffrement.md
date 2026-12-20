---
title: Chiffrer ses archives avec une clé GPG
description: Créer une clé, l'enregistrer, chiffrer les sauvegardes d'une tâche et les restaurer.
order: 8
label: Archives chiffrées
icon: i-lucide-lock
---

## Principe

Les archives sont chiffrées avec votre clé **publique**. Seule votre clé **privée**, que l'application ne demande jamais, permet de les ouvrir. Une personne qui accède à la destination (disque externe, NAS, cloud) ne peut donc pas lire leur contenu.

> Si vous perdez votre clé privée, vos archives chiffrées sont **définitivement illisibles**. Conservez-en une copie hors de ce serveur, et enregistrez une clé de secours.

## Mettre en place

Si vous n'avez pas encore de clé, créez-la **sur votre poste** :

```bash
gpg --quick-gen-key "Sauvegardes <vous@exemple.fr>"
```

Exportez la clé publique :

```bash
gpg --armor --export vous@exemple.fr > cle-publique.asc
```

1. Dans [Chiffrement](/encryption), cliquez sur **Ajouter une clé** et collez le contenu du fichier (ou chargez-le).
2. Comparez l'empreinte affichée avec celle de `gpg --fingerprint vous@exemple.fr`.
3. Dans la tâche, activez **Chiffrer les archives**.
4. Lancez la tâche, puis **testez une restauration** avant de compter dessus.

Sauvegardez aussi votre clé privée sur un support sûr :

```bash
gpg --armor --export-secret-keys vous@exemple.fr > cle-privee.asc
```

## Restaurer

Les archives chiffrées se terminent par `.tar.gz.gpg`. Sur une machine qui possède la clé privée :

```bash
# Lister le contenu
gpg --decrypt documents-20261114-030000.tar.gz.gpg | tar -tz

# Tout restaurer dans un dossier
mkdir -p /chemin/restauration
gpg --decrypt documents-20261114-030000.tar.gz.gpg | tar -xz -C /chemin/restauration
```

## À savoir

- Chaque archive est chiffrée pour **toutes** les clés enregistrées au moment de la sauvegarde. Une clé ajoutée ensuite n'ouvre pas les archives précédentes.
- Si une clé enregistrée est expirée ou révoquée, les tâches chiffrées **échouent** avec un message clair : aucune archive en clair n'est créée à la place. Si vous prolongez une clé, supprimez l'ancienne version puis ajoutez la nouvelle.
- Les archives déjà créées en clair ne sont pas chiffrées après coup. La [rétention](/help/retention) compte ensemble les archives chiffrées et non chiffrées de la tâche.
- Restent lisibles : vos fichiers source, le nom et la taille des archives, et la liste des fichiers affichée dans l'application.
