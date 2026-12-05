# Visionneuse de Photos - Compatible iOS 9

Visionneuse de photos simple compatible avec iPad 2 sous iOS 9, utilisant Supabase comme base de données et Vercel comme hébergeur.

Ce projet utilise le **même projet Supabase** que wishlist-copaing, avec une table séparée `photos`.

## 🎉 Nouveau : Mode Slideshow Automatique + PWA

L'application démarre automatiquement en **mode slideshow** avec :
- **Fondus doux** entre chaque photo (1.5 secondes)
- **Changement automatique** toutes les 30 secondes
- **Style Android TV** - plein écran, discret
- **Horloge** en haut à gauche style Android Auto
- **Mode PWA** pour plein écran sur iPad
- **Contrôles** : clavier (flèches, Escape, S) ou bouton "Arrêter"

## Compatibilité

- **iOS 9+** (iPad 2, iPhone 4S et supérieurs)
- **Safari 9+**
- **Navigateurs modernes** (Chrome, Firefox, Edge)

Le code utilise JavaScript ES5 et CSS compatible avec les anciens navigateurs.

## 🎮 Contrôles du Slideshow

### Clavier
- **Flèche gauche/droite** : Photo précédente/suivante
- **S** : Démarrer le slideshow
- **Escape** : Arrêter le slideshow

### Souris/Tactile
- **Clic sur le bouton "Arrêter"** : Arrêter le slideshow
- **Survol de l'écran** : Afficher les infos de la photo

### Personnalisation

Pour changer l'intervalle de temps entre les photos, modifiez dans `app.js` :
```javascript
var SLIDESHOW_INTERVAL = 30000; // en millisecondes (30 secondes)
```

Pour changer la durée du fondu, modifiez dans `style.css` :
```css
.slideshow-image {
    transition: opacity 1.5s ease-in-out; /* durée du fondu */
}
```

## 📱 Mode PWA (Progressive Web App)

L'application est configurée comme PWA pour un affichage en plein écran sur iPad.

### Installation sur iPad (iOS 9+)

1. Ouvrez Safari et allez sur https://photo-viewer-coral.vercel.app
2. Cliquez sur le bouton "Partager" (icône carré avec flèche vers le haut)
3. Sélectionnez "Ajouter à l'écran d'accueil"
4. L'application sera ajoutée comme une app native

### Mode Plein Écran

Une fois ajoutée à l'écran d'accueil :
- Lancez l'application depuis l'écran d'accueil
- Elle s'ouvrira en plein écran sans barre d'adresse
- Parfait pour le mode veille style Android TV

### Note iOS 9

iOS 9 a un support limité pour les PWA. L'application utilise :
- Meta tags Apple pour le plein écran
- Theme color noir pour un affichage optimal
- Orientation paysage préférée (configuré dans manifest.json)

## Structure du projet

```
photo-viewer/
├── index.html              # Page principale de la visionneuse
├── admin.html              # Page admin pour gérer les photos (import en masse inclus)
├── style.css               # Styles compatibles iOS 9
├── app.js                  # JavaScript ES5 (configuré avec le projet Supabase existant)
├── manifest.json           # Configuration PWA
├── package.json            # Dépendances
├── vercel.json             # Configuration Vercel
├── supabase-setup.sql      # Script SQL pour créer la table photos
├── .gitignore              # Fichiers à ignorer
└── README.md               # Documentation
```

## Configuration Supabase

**Note :** Ce projet utilise déjà le même projet Supabase que wishlist-copaing. Les identifiants sont déjà configurés dans `app.js`.

### Créer la table "photos"

Dans le SQL Editor de Supabase (https://supabase.com/dashboard/project/prkzmvxjgcmedfenicqk/sql/new), exécutez le script `supabase-setup.sql` :

```bash
cat supabase-setup.sql
```

Ou copiez-collez le contenu directement dans l'éditeur SQL.

Le script créera :
- La table `public.photos` avec UUID comme clé primaire (comme les autres tables)
- Colonne `image_data` pour stocker les images en base64 (data URL)
- Les index nécessaires pour la performance
- Les politiques RLS pour l'accès public (lecture/écriture)
- La configuration du temps réel (optionnel)

### Ajouter des photos

Les photos sont stockées en **base64** directement dans la base de données.

#### Option 1: Via le SQL Editor

```sql
-- Exemple d'insertion avec une image en base64
insert into public.photos (title, description, image_data) values
  ('Photo 1', 'Description de la photo 1', 'data:image/jpeg;base64,/9j/4AAQSkZJRg...');
```

Pour convertir une image en base64, vous pouvez utiliser :
- Des outils en ligne comme [base64-image.de](https://www.base64-image.de/)
- La fonction dans votre navigateur : `FileReader.readAsDataURL()`

#### Option 2: Via l'interface admin (recommandé)

Ouvrez `https://photo-viewer-coral.vercel.app/admin.html`

**Ajouter une photo individuelle** :
- Entrez un titre
- Entrez une description (optionnel)
- Sélectionnez une image
- Cliquez sur "Uploader"

**Import en masse** :
- Cliquez sur "Sélectionner plusieurs images"
- Sélectionnez toutes les images que vous voulez importer
- (Optionnel) Entrez un préfixe pour les titres (ex: "Vacances 2024")
- Cliquez sur "Importer en masse"
- Une barre de progression affiche l'avancement
- Les images sont uploadées une par une automatiquement

**Note** : chaque image stockée est limitée à **2 Mo**. Au-delà, elle est redimensionnée (max 1920 px) et compressée en JPEG, pour rester affichable sur l’iPad 2.

### Photos iPhone (HEIC)

Les fichiers HEIC sont convertis dans la page admin, avant l’envoi :
- décodage HEIC dans le navigateur (ordinateur récent)
- enregistrement en **JPEG** (ou PNG s’il tient dans 2 Mo)
- data URL base64, que l’iPad 2 sous iOS 9 peut afficher

La section **Convertir un HEIC** permet aussi de récupérer le base64 sans l’envoyer tout de suite. L’iPad 2 ne fait pas cette conversion : iOS 9 n’a ni HEIC ni WebAssembly.

#### Option 3: Via l'interface Supabase Table Editor

1. Allez dans Table Editor > photos
2. Cliquez sur "Insert row"
3. Remplissez les champs :
   - title: Titre de la photo
   - description: Description (optionnel)
   - image_data: Collez votre chaîne base64 (doit commencer par `data:image/...;base64,...`)

#### Option 4: Via un script d'upload

Vous pouvez créer un script simple pour uploader des images :

```javascript
// Exemple de conversion d'un fichier en base64
var reader = new FileReader();
reader.onload = function(e) {
    var base64 = e.target.result; // Contient le data URL complet
    // Envoyer base64 à Supabase
};
reader.readAsDataURL(file);
```

## Développement local

### Installer les dépendances

```bash
npm install
```

### Lancer le serveur local

```bash
npm start
```

Le site sera accessible sur `http://localhost:3000`

## Déploiement sur Vercel

### Option 1: Via l'interface web

1. Créez un compte sur [vercel.com](https://vercel.com)
2. Importez ce projet depuis GitHub
3. Déployez (pas besoin de variables d'environnement, les identifiants sont dans app.js)

### Option 2: Via CLI

1. Installer Vercel CLI:
```bash
npm i -g vercel
```

2. Se connecter:
```bash
vercel login
```

3. Déployer:
```bash
vercel
```

Pour la production:
```bash
vercel --prod
```

## Structure de la table photos

| Colonne | Type | Description |
|---------|------|-------------|
| id | UUID | Identifiant unique (auto, gen_random_uuid()) |
| title | TEXT | Titre de la photo |
| description | TEXT | Description de la photo |
| image_data | TEXT | Image encodée en base64 (data URL, obligatoire) |
| created_at | TIMESTAMPTZ | Date de création (auto, now()) |

## Personnalisation

### Changer le nom de la table

Si vous utilisez un autre nom de table que "photos", modifiez dans `app.js`:

```javascript
supabase
    .from('votre_table')  // Remplacez 'photos' par votre nom de table
    .select('*')
```

### Ajouter plus de champs

1. Ajoutez les colonnes dans Supabase
2. Modifiez `displayPhotos()` et `createPhotoItem()` dans `app.js` pour afficher les nouveaux champs

### Format des images en base64

Les images doivent être au format **data URL** complet :
```
data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBD...
data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...
```

#### Recommandations pour la taille des images

Comme les images sont stockées en base64 dans la base de données :
- **Compressez vos images** avant conversion (JPEG qualité 70-80%)
- **Limitez la taille** à ~1-2 MB par image pour éviter les problèmes de performance
- **Privilégiez le format JPEG** pour les photos (plus compact que PNG)
- Supabase a une limite de 1MB par champ TEXT, mais peut varier selon le plan

#### Conversion en base64

Via un outil en ligne :
1. Allez sur [base64-image.de](https://www.base64-image.de/)
2. Uploadez votre image
3. Copiez le résultat (il doit commencer par `data:image/...`)

Via JavaScript (navigateur moderne) :
```javascript
var reader = new FileReader();
reader.onload = function(e) {
    console.log(e.target.result); // Votre data URL
};
reader.readAsDataURL(file);
```

## Notes de compatibilité iOS 9

### Ce qui est utilisé:
- **JavaScript ES5** (var, fonctions classiques, pas de async/await)
- **Promesses** (supportées dans iOS 9)
- **CSS classique** (float, position, pas de Grid/Flexbox)
- **Supabase JS v1.35.7** (dernière version compatible ES5)

### Ce qui est évité:
- ES6+ (let, const, arrow functions, async/await)
- CSS Grid (non supporté)
- CSS Variables (non supporté)
- Service Workers (non supporté)
- Fetch API (utilisation de XHR via Supabase)

## Upload d'images

Les images sont stockées en base64 dans la base de données. Pour ajouter des images :

### Méthodes d'upload

1. **Via le SQL Editor** : Insérez directement avec vos données base64
2. **Via l'interface Supabase** : Table Editor > Insert row
3. **Via upload-example.html** : Interface d'upload simple fournie avec le projet

### Utiliser upload-example.html

Un fichier `upload-example.html` est fourni pour uploader facilement des images :

1. Ouvrez `upload-example.html` dans votre navigateur
2. Remplissez le titre et la description
3. Sélectionnez une image
4. Cliquez sur "Uploader"

**Note :** Ce fichier est fourni à titre d'exemple. Pour la production, vous devriez :
- Ajouter une authentification
- Limiter la taille des images côté serveur
- Ajouter une validation plus robuste

## Dépannage

### Les photos ne s'affichent pas
- Vérifiez que la table "photos" existe et contient des données
- Exécutez le script `supabase-setup.sql` dans le SQL Editor
- Vérifiez la console du navigateur pour les erreurs

### Erreur CORS sur Supabase
- Vérifiez que votre domaine Vercel est autorisé dans les paramètres Supabase
- Ajoutez votre domaine dans Settings > API > CORS

### Performance sur iPad 2
- Limitez le nombre de photos affichées (ajoutez `.limit(20)` dans la requête)
- Compressez les images avant conversion en base64 (max 1-2 MB par image)
- Le base64 augmente la taille de ~33%, donc prévoyez en conséquence
- Utilisez JPEG avec qualité 70-80% pour les photos

## Licence

MIT
