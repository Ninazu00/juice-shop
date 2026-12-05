# OWASP Juice Shop – Remediated Version

Data Privacy Project | The British University in Egypt | 2026–2027

## Overview

This repository contains the remediated source code of OWASP Juice Shop.This guide explains how to build and run a custom Docker image after cloning the code.

## 1. Prerequisites

- Git
- Docker Engine (Linux) or Docker Desktop (Windows/macOS)
- A web browser
- Burp Suite 

Start Docker Desktop if using Windows or macOS. On Linux systems using systemd, start Docker if necessary:

```bash
sudo systemctl start docker
```

Verify that Git and Docker are available:

```bash
git --version
docker --version
docker info
```

On Linux, prefix Docker commands with `sudo` if your account requires elevated permissions.

## 2. Clone the GitHub Repository


```bash
git clone <repository-url>
cd <repository-folder>
```
```
The image should appear as `juice-shop-remediated` with the tag `v1`.
```

## 4. Run the Remediated Application

```bash
docker run -d --name juice-shop-fixed -p 127.0.0.1:3001:3000 juice-shop-remediated:v1
```

- `-d`: runs the container in the background.
- `--name`: assigns a name to the container.
- `-p`: maps local port 3001 to application port 3000 inside the container, restricting access to localhost.

Check the running container:

```bash
docker ps
docker logs juice-shop-fixed
```

Once the application has started, open:

**http://localhost:3001**

## 5. Run the Original Version (Optional)

For a before-and-after comparison, run the official vulnerable Juice Shop image separately:

```bash
docker run -d --name juice-shop-original -p 127.0.0.1:3000:3000 bkimminich/juice-shop
```
| Version | URL | Purpose |
| --- | --- | --- |
| Original | http://localhost:3000 | Demonstrate vulnerabilities before remediation |
| Remediated | http://localhost:3001 | Verify security fixes |
