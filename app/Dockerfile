# =========================================================
# Image de l'application billcare
# =========================================================

# Image de base officielle, légère (Alpine) et avec une version précise de Node
FROM node:22-alpine

# Mode production : Express désactive ses messages de débogage
ENV NODE_ENV=production

# Dossier de travail dans le conteneur
WORKDIR /app

# 1. Dépendances d'abord : tant que package.json ne change pas,
#    Docker réutilise cette étape (build beaucoup plus rapide)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 2. Puis le code de l'application
COPY server.js ./
COPY public ./public

# 3. Sécurité : l'app ne tourne pas en administrateur (root),
#    mais avec l'utilisateur « node » prévu par l'image
USER node

# Port sur lequel l'app écoute
EXPOSE 3000

# Docker vérifie toutes les 30 s que l'app répond
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

# Commande de démarrage
CMD ["node", "server.js"]