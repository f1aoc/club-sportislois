# Club Sportislois — site web

Site vitrine de la salle de sport **Club Sportislois**, 25 boulevard Paul Pons, 84800 L'Isle-sur-la-Sorgue.
Coaching inclus • Tarifs sans engagement • Remise en forme • Musculation.

## Pages

| Fichier | Page |
|---|---|
| `index.html` | Accueil |
| `a-propos.html` | À propos |
| `services.html` | Services |
| `contact.html` | Contact |
| `mentions-legales.html` | Mentions légales |
| `404.html` | Page introuvable (liens absolus : domaine à la racine) |

## Technique

- HTML, CSS et JavaScript statiques, sans étape de compilation.
- Animations : [GSAP](https://gsap.com/) 3.13 + ScrollTrigger, défilement doux [Lenis](https://lenis.darkroom.engineering/) (ordinateur).
- Photos et vidéo hébergées sur Cloudinary ; avis Google via Elfsight (accueil).
- Tous les liens sont relatifs : le site fonctionne à la racine d'un domaine comme dans un sous-dossier (GitHub Pages compris).

## Lancer en local

```powershell
python -m http.server 5520
```

Puis ouvrir http://localhost:5520.

## Mise en ligne avec GitHub Pages

Settings → Pages → *Deploy from a branch* → branche `main`, dossier `/ (root)`.
