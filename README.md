# Homego

A small, self-hosted home page for LAN services. Homego has an Apple TV-inspired interface, responsive navigation cards, groups, instant search, light/dark themes, and an edit mode. Configuration lives in a human-readable YAML file—there is no database.

## Features

- Fast, responsive dashboard with no frontend framework or build step
- Service groups, a searchable bundled Lucide icon catalog, and custom image uploads
- Searchable [selfh.st/icons](https://selfh.st/icons/) integration
- In-browser editing with drag-and-drop card sorting and atomic YAML saves
- Manual YAML editing with a **Reload YAML** action
- System, light, and dark themes
- Compact, standard, and large card density settings
- Multi-architecture container images for Intel and ARM Synology models
- One runtime dependency and a compact Alpine-based image

## Run locally

Requires Node.js 22 or newer.

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

Homego reads `data/config.yaml`. Changes made in edit mode are written back to the same file. You can also edit it in a text editor, then enter edit mode and select **Reload YAML**.

```yaml
title: Home
subtitle: Your space. One place.
logoText: HOMEGO # set an empty string for icon-only branding
theme: system # system, dark, or light
cardSize: standard # compact, standard, or large
groups:
  - id: media
    name: Media
    services:
      - id: jellyfin
        name: Jellyfin
        url: https://jellyfin.local
        icon: clapperboard
        description: Movies & shows
```

Built-in icons use names from Homego's bundled Lucide catalog, such as `house`, `hard-drive`, `activity`, or `clapperboard`. Run `npm run build:icons` after updating the Lucide development dependency to regenerate the catalog. selfh.st icons use the `sh:<reference>` format, such as `sh:immich` or `sh:home-assistant`, and use the original artwork by default. Set `iconVariant: light` to use the light asset. Card icon backgrounds are enabled by default; set `iconBackground: false` to remove one. Uploaded images are saved under `data/uploads` and referenced by path in YAML.

## Build and publish with GitHub

1. Create a GitHub repository and push this project to its `main` branch.
2. In the repository, open **Actions** and enable workflows if prompted.
3. The included workflow tests the app, builds `linux/amd64` and `linux/arm64`, then publishes `ghcr.io/seancheung/homego:latest`.
4. If the package is private, create a GitHub personal access token with `read:packages` permission for your NAS. Public packages can be pulled without signing in.

Pushing a tag such as `v1.0.0` also creates versioned image tags.

## Deploy on Synology with Container Manager

1. Copy `docker-compose.yml` into a new folder on the NAS, for example `/volume1/docker/homego`.
2. Replace `YOUR_GITHUB_USERNAME` in the image name.
3. Create a `data` subfolder and optionally place your `config.yaml` in it. Homego creates a starter config when none exists.
4. In **Container Manager → Project**, create a project from the Compose file, or connect over SSH and run:

```bash
cd /volume1/docker/homego
docker compose up -d
```

Then open `http://<nas-address>:3080`. The `./data:/app/data` volume preserves the YAML file and uploaded icons across upgrades.

To update:

```bash
docker compose pull
docker compose up -d
```

### Private GHCR package

Sign in once before starting the Compose project:

```bash
echo 'YOUR_GITHUB_TOKEN' | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
```

## Security note

Homego is intended for a trusted LAN. Edit mode has no authentication. If you expose it beyond your private network, place it behind an authenticated reverse proxy and HTTPS.
