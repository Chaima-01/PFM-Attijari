# ── Étape 1 : export web statique d'Expo ──
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# "/" => le client appelle "/api/..." sur la même origine (proxy nginx)
ARG EXPO_PUBLIC_API_BASE_URL=/
ENV EXPO_PUBLIC_API_BASE_URL=$EXPO_PUBLIC_API_BASE_URL
RUN npx expo export --platform web --output-dir dist

# ── Étape 2 : service par nginx ──
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
