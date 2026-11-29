# FeWo Willrich

Website der Ferienwohnungen **FeWo Willrich** in Blankenheim-Reetz in der Eifel: drei Apartments in einer umgebauten Scheune (Naturstein, Holzbalken, 1 ha Garten), dazu Seiten zu Ausflugszielen in der Umgebung, Preise und Kontakt.

Die Seite ist eine statische Website ohne Build-Schritt, bestehend aus HTML, CSS (Tailwind per CDN) und Vanilla-JavaScript. Ausgeliefert wird sie von nginx in einem Docker-Container.

- **Live:** https://fewo-willrich.de
- **Sprachen:** Deutsch (Standard) und Englisch, umschaltbar per Flaggen-Button

## Funktionen

- Einseitige Landingpage mit Hero-Video, Willkommensbereich, Vorstellung der drei Apartments (Fotos und Videotouren), Umgebungsbereich, Preisrechner mit Anfrage-Vorbelegung und Kontaktbereich
- Zehn Detailseiten zu Ausflugszielen (z. B. Nürburgring, Phantasialand, Eifelsteig, Burg Blankenheim, Radioteleskop Effelsberg, Vulkaneifel-Maare)
- Zweisprachige Oberfläche inklusive Detailseiten, Impressum und Datenschutzerklärung; die Sprachwahl wird im Browser gespeichert
- Cookie-Banner: Google Analytics wird erst nach ausdrücklicher Zustimmung geladen (IP-Anonymisierung aktiv)
- Kontaktformular (Versand über [FormSubmit](https://formsubmit.co), ohne eigenen Server)
- Responsives Layout mit mobiler Navigation und einer mobilen Sticky-CTA-Leiste
- Schema.org-Daten (`LodgingBusiness`), Open-Graph- und Twitter-Card-Metadaten, `sitemap.xml` und `robots.txt`
- Medien werden selbst ausgeliefert (Fotos, Videos mit Vorschaubild), mit Caching-Headern

## Tech-Stack

| Bereich | Technik |
| --- | --- |
| Frontend | HTML5, Tailwind CSS (Play-CDN), Vanilla JavaScript |
| Schriften | Google Fonts (Cormorant Garamond, DM Sans) |
| Webserver | nginx (Alpine) mit gzip und Caching-/Security-Headern |
| Container | Docker (Multi-Plattform: `linux/amd64`, `linux/arm64`) |
| Hosting | Hostinger VPS mit Docker Compose, Traefik als Reverse Proxy (TLS) |
| CI/CD | GitHub Actions, Image-Registry GitHub Container Registry (GHCR) |

## Projektstruktur

```
.
├── Dockerfile                 # nginx:alpine + statische Website
├── docker-compose.yml         # Produktions-Deployment inkl. Traefik-Labels
├── .dockerignore              # Build-Kontext: nur website/
├── .github/workflows/
│   └── docker-build.yml       # Baut und pusht das Image nach GHCR
├── .claude/launch.json       # Start-Konfiguration für lokale Vorschau
└── website/
    ├── index.html            # Landingpage (Willkommen, Apartments, Umgebung, Preise, Kontakt)
    ├── translations.js       # Alle Texte DE/EN + Sprachumschaltung
    ├── cookie-consent.js     # Cookie-Banner und Google-Analytics-Einbindung
    ├── nginx.conf            # nginx-Konfiguration im Container
    ├── impressum.html        # Impressum
    ├── datenschutz.html      # Datenschutzerklärung
    ├── aktivitaeten/         # Detailseiten zu Ausflugszielen
    ├── images/               # Fotos (JPG)
    ├── videos/               # Videos (MP4) mit Vorschaubildern
    ├── robots.txt
    └── sitemap.xml
```

## Voraussetzungen

- Für die lokale Vorschau: ein beliebiger statischer Webserver (z. B. Node.js mit `npx`) **oder** Docker
- Für Änderungen an den Texten: Texte liegen in `website/translations.js` (DE und EN) sowie teils direkt in den HTML-Dateien
- Internetverbindung im Browser (Tailwind-CDN, Google Fonts, optional Google Analytics)

## Lokal starten

**Variante 1: Statischer Webserver**

```bash
npx serve website -l 3456
# dann http://localhost:3456 im Browser öffnen
```

Alternativ: `python3 -m http.server 3456 --directory website`

**Variante 2: Wie im Produktivbetrieb (Docker)**

```bash
docker build -t fewo-willrich .
docker run --rm -p 8080:80 fewo-willrich
# dann http://localhost:8080 im Browser öffnen
```

Es gibt keinen Build-Schritt, keine Abhängigkeiten und keine Tests. Änderungen an HTML, CSS oder JS sind nach einem Neuladen sofort sichtbar.

## Deployment

Die Seite läuft auf dem Hostinger-VPS `srv1248025.hstgr.cloud` (VM-ID `1248025`) als Docker-Compose-Projekt `fewo-willrich`. Deployt wird über den Hostinger-MCP-Server, nicht über die Hostinger-Weboberfläche. Bei jeder Änderung gilt diese Reihenfolge:

1. **Committen und auf `master` pushen.** Der Workflow `.github/workflows/docker-build.yml` baut das Image `ghcr.io/larswillrich/fewo-willrich` für `linux/amd64` und `linux/arm64` und pusht es nach GHCR (Tags `:latest` und Commit-SHA). Der Workflow lässt sich außerdem manuell über „Run workflow“ starten.
2. **Auf den erfolgreichen Build warten.** Erst deployen, wenn der Lauf grün ist: `gh run list --workflow docker-build.yml --limit 1` zeigt den Lauf, `gh run watch <run-id> --exit-status` wartet auf das Ende. Schlägt der Lauf fehl, wird nicht deployt.
3. **Deployen.** Über den MCP-Server die Operation `vps_docker_update` mit `virtualMachineId: 1248025` und `projectName: "fewo-willrich"` ausführen. Sie zieht die neuen `:latest`-Images und erstellt die Container neu.
4. **Prüfen.** Mit `vps_docker_list` bzw. `vps_docker_containers` kontrollieren, dass der Container läuft; bei Problemen `vps_docker_logs` lesen und die Seite im Browser aufrufen.

Traefik übernimmt TLS (Let’s-Encrypt-Zertifikatsresolver `mytlschallenge`) und leitet `www.fewo-willrich.de` per Redirect auf `fewo-willrich.de` weiter. Das Netzwerk `traefik-proxy` muss auf dem Host als extern existierendes Docker-Netzwerk vorhanden sein.

## Konfiguration

Die Website hat keine Laufzeit-Umgebungsvariablen und keine Geheimnisse im Repository. Konfiguriert wird direkt in den Dateien:

| Was | Wo |
| --- | --- |
| Domain und Traefik-Routing | `docker-compose.yml` (Labels `traefik.http.routers.*`) |
| Webserver-Verhalten, Caching, Security-Header | `website/nginx.conf` |
| Google-Analytics-Mess-ID | `website/cookie-consent.js` (Konstante `GA_ID`) |
| Kontaktdaten und Adresse | `website/index.html` (JSON-LD), `website/impressum.html`, `website/translations.js` |
| Empfänger des Kontaktformulars | `website/index.html`, Funktion des Kontaktformulars (FormSubmit-URL mit Empfängeradresse). Die Adresse muss bei FormSubmit einmalig bestätigt werden. |
| Preise | `website/translations.js` bzw. Abschnitt „Preise“ in `website/index.html` |
| Sitemap-Einträge | `website/sitemap.xml` (bei neuen Unterseiten ergänzen) |

Für das CI-Image braucht GitHub Actions nur das automatisch bereitgestellte `GITHUB_TOKEN`; es werden keine eigenen Secrets benötigt. Auch die Website selbst enthält keine Zugangsdaten.

## Datenschutz

Google Analytics wird nur nach Zustimmung im Cookie-Banner geladen. Die Sprachwahl und die Zustimmung werden im `localStorage` des Browsers gespeichert (Schlüssel `fewo-lang` bzw. `cookie-consent`). Details stehen in der Datenschutzerklärung (`website/datenschutz.html`).

## Lizenz

Dieses Repository enthält keine Open-Source-Lizenz. Texte, Fotos und Videos sind urheberrechtlich geschützt und dürfen ohne Zustimmung des Betreibers nicht weiterverwendet werden.
