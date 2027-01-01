# Construction
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Exécution : nginx sert le site et transmet /api au backend.
FROM nginx:stable-alpine
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/innogec-light-frontend/browser /usr/share/nginx/html
ENV INNOGEC_API=http://backend:8080
EXPOSE 80
