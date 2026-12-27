# Mise en production de Proxi'Clic

Ce guide liste ce qu'il faut faire **en dehors du code** pour ouvrir le site au public, sur Vercel (prototype actuel)
puis sur le VPS Contabo (hébergement prévu). Le code applique déjà : mentions légales, politique de confidentialité,
CGU avec case à cocher, suppression et export du compte, aidants majeurs, mots de passe de 12 caractères,
limitation des tentatives stockée en base, sessions révocables, CSP, assistant IA signalé comme tel.

## 1. Variables d'environnement

Toutes sont décrites dans `.env.example`. En production, au minimum :

| Variable | Valeur |
| --- | --- |
| `DATABASE_URL` | base de production |
| `SESSION_SECRET` | `openssl rand -base64 48` — **une valeur propre à la production**, jamais partagée |
| `LEGAL_EDITOR_NAME`, `LEGAL_PUBLICATION_DIRECTOR`, `LEGAL_CONTACT_EMAIL` | à valider avec le responsable juridique |
| `LEGAL_HOST` / `LEGAL_HOST_PHONE` | `vercel` ou `contabo`, et le téléphone de l'hébergeur relevé sur son site |
| `LEGAL_TURSO_DPA` | `1` une fois la base Turso sur une offre payante (voir § 3) ; ne pas la mettre avant |
| `GROQ_API_KEY` | facultatif ; activer **Zero Data Retention** dans les Data Controls du compte Groq |
| `APP_URL` | adresse publique du site, sans `/` final (ex. `https://proxiclic.fr`) : liens des e-mails |
| `BREVO_API_KEY`, `EMAIL_FROM` | envoi des e-mails (voir § 1 bis) |
| `ADMIN_EMAILS` | adresses des administrateurs (page `/admin`), séparées par des virgules |
| `CRON_SECRET` | `openssl rand -base64 32` : protège la purge quotidienne appelée par Vercel |

Au démarrage, le serveur écrit dans ses journaux la liste des réglages manquants (`⚠ Réglages manquants`).
Tant que les variables `LEGAL_*` ne sont pas remplies, les pages légales affichent « [à compléter] » : le site
ne doit pas être ouvert au public dans cet état (LCEN, art. 6).

## 1 bis. E-mails (Brevo)

Les e-mails servent à confirmer l'adresse à l'inscription, à réinitialiser un mot de passe oublié et à prévenir
les membres : proposition reçue, confirmée, non retenue ou annulée, nouveau message. Les administrateurs sont
prévenus d'un nouveau signalement.

1. Créer un compte sur brevo.com (offre gratuite : 300 e-mails par jour).
2. Dans **Expéditeurs, domaines et IP dédiées**, ajouter votre domaine et créer chez votre registrar les
   enregistrements DNS demandés (DKIM, DMARC). Sans eux, les e-mails arrivent dans les indésirables.
3. Créer une clé API (**SMTP et API** → **Clés API**) et la mettre dans `BREVO_API_KEY`.
4. Mettre une adresse de ce domaine dans `EMAIL_FROM` (ex. `ne-pas-repondre@proxiclic.fr`).
5. Accepter le DPA de Brevo (sous-traitant, RGPD art. 28). Brevo est déjà cité dans la politique de confidentialité.

Sans ces réglages, le site fonctionne mais aucun e-mail ne part : les nouveaux membres ne peuvent pas confirmer
leur adresse (donc ni publier ni proposer leur aide), un mot de passe oublié ne peut pas être changé et personne
n'est prévenu de ce qui se passe sur le site.

Les notifications s'arrêtent à 200 e-mails par jour, pour garder de la place aux inscriptions dans l'offre gratuite.
Offre Brevo plus grande : augmenter `NOTICE_DAILY_LIMIT`. Les comptes fictifs `@example.fr` ne reçoivent jamais rien.

## 1 ter. Administration et modération

Mettre votre adresse dans `ADMIN_EMAILS`, puis vous inscrire avec cette adresse et la confirmer : un lien
« Administration » apparaît dans le menu. La page `/admin` permet de rechercher un membre, de suspendre ou
réactiver un compte, de supprimer un compte avec toutes ses données, de retirer un avis ou une demande.
Chaque action est écrite dans les journaux du serveur (`[admin] …`). Un administrateur ne peut pas viser
son propre compte ni celui d'un autre administrateur.

## 1 quater. Purge automatique

Sur Vercel, `vercel.json` déclare une tâche planifiée qui appelle `/api/cron/purge` chaque nuit ; Vercel envoie
`CRON_SECRET` tout seul. Elle supprime les comptes inactifs depuis 3 ans, les comptes jamais confirmés après
30 jours, les demandes annulées depuis 12 mois et les liens expirés. Sur le VPS, c'est le cron de la § 4.

Changer `SESSION_SECRET` déconnecte tout le monde : à faire si l'ancienne valeur a pu fuiter.

## 2. Comptes de démonstration

La migration `0006_rotate_demo_passwords` remplace le mot de passe de tous les comptes `@example.fr` (l'ancien
était publié dans l'historique du dépôt) et ferme leurs sessions. Elle s'exécute au prochain déploiement
(`npm run build` lance les migrations).

- Pour choisir un autre mot de passe plus tard : `SEED_PASSWORD="…" npm run db:rotate-demo` avec la
  `DATABASE_URL` de production.
- Tant que des comptes `@example.fr` existent, un bandeau « Site de démonstration » s'affiche (les faux avis
  présentés comme réels sont interdits, Code de la consommation L121-4).
- **Pour une présentation** : mettre `SEED_DEMO=1` et `SEED_PASSWORD=<mot de passe choisi>` dans Vercel, puis
  redéployer. Si la base est vide, elle est remplie avec les données de démonstration (10 membres, demandes,
  rendez-vous, avis avec photos, messages). Une base qui contient déjà des membres n'est jamais touchée.
  Retirer `SEED_DEMO` avant l'ouverture.
- **Avant l'ouverture au public : retirer les données de démonstration** avec
  `DATABASE_URL=<base de production> npm run db:remove-demo`. Seuls les comptes `@example.fr` sont supprimés,
  avec leurs demandes, avis et messages ; le bandeau « Site de démonstration » disparaît.
- `db:seed` refuse désormais de tourner dès qu'un vrai membre est inscrit (il effacerait toute la base).

## 3. Vercel (prototype)

- `vercel.json` fixe la région des fonctions à Paris (`cdg1`). Vérifier que la base de données est elle aussi
  dans l'Union européenne.
- Sur Vercel, une base SQLite en fichier (`file:…`) ne garde pas les données. Il faut une base libSQL distante,
  par exemple Turso, créée dans une région européenne :
  `DATABASE_URL="libsql://<base>.turso.io?authToken=<jeton>"`. Activer ses sauvegardes automatiques.
- **Avant d'accueillir de vrais membres : passer la base Turso sur une offre payante.** Turso appartient à Supabase
  depuis octobre 2026. Son contrat de données (DPA) ne couvre pas l'offre gratuite, et ses conditions demandent
  alors de ne pas y mettre de données personnelles soumises au RGPD (<https://supabase.com/terms>, art. 7.b, lu le
  25/12/2026). Mettre ensuite `LEGAL_TURSO_DPA=1` : la politique de confidentialité, qui affiche Turso et le lieu de
  stockage d'après `DATABASE_URL`, indique alors les garanties prévues.
- Durée des sauvegardes Turso : 1 jour (Free), 10 jours (Developer), 30 jours (Scaler). La politique de
  confidentialité annonce 30 jours au plus : la corriger en cas de passage à l'offre Pro (90 jours).
- Accepter le DPA de Vercel et conserver ceux de Vercel et de Supabase (sous-traitants, RGPD art. 28).

## 3 bis. Votre nom de domaine sur Vercel

1. Vercel → projet → **Settings** → **Domains** → **Add**, saisir `votre-domaine.fr` puis `www.votre-domaine.fr`.
2. Chez votre registrar, créer les enregistrements DNS indiqués par Vercel (en général un `A` vers l'adresse
   donnée pour le domaine nu et un `CNAME` vers `cname.vercel-dns.com` pour `www`).
3. Le certificat HTTPS est créé automatiquement. Choisir le domaine principal ; l'autre redirige vers lui.
4. Mettre `APP_URL=https://votre-domaine.fr` dans les variables d'environnement, puis redéployer.
5. Créer l'adresse `EMAIL_FROM` et l'adresse de contact `LEGAL_CONTACT_EMAIL` sur ce domaine.

## 4. VPS Contabo

### Système

```bash
adduser --disabled-password proxiclic          # utilisateur dédié, sans droits root
apt update && apt install -y nginx certbot python3-certbot-nginx ufw fail2ban unattended-upgrades sqlite3
dpkg-reconfigure -plow unattended-upgrades     # mises à jour de sécurité automatiques
ufw default deny incoming && ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable
```

Dans `/etc/ssh/sshd_config` : `PasswordAuthentication no` et `PermitRootLogin no` (après avoir installé
votre clé SSH), puis `systemctl reload ssh`.

### Application

```bash
# en tant que proxiclic, dans /home/proxiclic/app
npm ci && npm run build
chmod 600 .env data/proxitech.db
```

`/etc/systemd/system/proxiclic.service` :

```ini
[Unit]
Description=Proxi'Clic
After=network.target

[Service]
User=proxiclic
WorkingDirectory=/home/proxiclic/app
Environment=NODE_ENV=production PORT=3000 HOSTNAME=127.0.0.1
ExecStart=/usr/bin/npm start
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/home/proxiclic/app/data

[Install]
WantedBy=multi-user.target
```

### nginx et HTTPS

```nginx
server {
    server_name proxiclic.eu www.proxiclic.eu;
    client_max_body_size 5m;   # avis avec 3 photos

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        # Indispensable : on écrase l'IP fournie par le client, sinon la limitation des tentatives
        # de connexion peut être contournée.
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
certbot --nginx -d proxiclic.eu -d www.proxiclic.eu --redirect   # HTTPS + renouvellement automatique
```

### Sauvegardes chiffrées et purge

`/etc/cron.d/proxiclic` :

```cron
# Purge quotidienne (durées de conservation de la politique de confidentialité)
15 3 * * * proxiclic cd /home/proxiclic/app && npm run db:purge >> /home/proxiclic/purge.log 2>&1
# Sauvegarde chiffrée quotidienne, gardée 30 jours
30 3 * * * proxiclic /home/proxiclic/backup.sh
```

`/home/proxiclic/backup.sh` (la clé publique GPG est celle d'un membre de l'équipe ; la clé privée n'est
jamais sur le VPS) :

```bash
#!/bin/sh
set -e
d=$(date +%F)
sqlite3 /home/proxiclic/app/data/proxitech.db ".backup /tmp/proxiclic-$d.db"
gpg --batch --yes --trust-model always -r sauvegarde@proxiclic.eu -o /home/proxiclic/backups/proxiclic-$d.db.gpg -e /tmp/proxiclic-$d.db
rm /tmp/proxiclic-$d.db
find /home/proxiclic/backups -name '*.gpg' -mtime +30 -delete
# Copier ensuite les sauvegardes hors du VPS (rclone, scp…) : un snapshot n'est pas une sauvegarde.
```

Tester une restauration au moins une fois avant l'ouverture.

### Démarches

- Accepter le contrat de traitement des données (DPA) de Contabo et le conserver.
- Passer `LEGAL_HOST=contabo` et renseigner `LEGAL_HOST_PHONE`.
- Mettre à jour la politique de confidentialité si d'autres services sont ajoutés (envoi d'e-mails, supervision).

## 5. Reste à faire côté juridique (non technique)

- Valider le texte des mentions légales, de la politique de confidentialité et des CGU (`src/app/…/page.tsx`).
- Tenir le registre des traitements (RGPD art. 30) et réaliser l'analyse d'impact (AIPD) : public vulnérable,
  notation des aidants.
- Vérifier la couverture responsabilité civile des aidants et souscrire une RC pour la plateforme.
- Vérifier les garanties de transfert proposées par Groq (clauses contractuelles types) avant d'activer l'IA.
- Recherche d'antériorité INPI / EUIPO sur le nom « Proxi'Clic ».
