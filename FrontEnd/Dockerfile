# ==========================================
# WinkWear FrontEnd - Multi-Stage Production Dockerfile
# ==========================================
FROM node:26-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Optional build-time Vite environment variables
ARG VITE_API_BACKEND_URL
ARG VITE_API_FRONTEND_URL
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_SITE_URL=https://winkandwear.com
ARG VITE_USD_TO_INR_RATE=85

ENV VITE_API_BACKEND_URL=$VITE_API_BACKEND_URL
ENV VITE_API_FRONTEND_URL=$VITE_API_FRONTEND_URL
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
ENV VITE_SITE_URL=$VITE_SITE_URL
ENV VITE_USD_TO_INR_RATE=$VITE_USD_TO_INR_RATE

RUN npm run build

# Static production server with SPA routing & security headers
FROM nginx:1.27-alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
