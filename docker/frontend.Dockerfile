# Frontend: dist host'ta derlenir (cd frontend; npx vite build), nginx sunar ve /api,/ws'i backend'e aktarir.
FROM nginx:1.27-alpine
# Sablon: nginx imaji acilista ${APP_HSTS_VALUE} gibi ortam degiskenlerini doldurur
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY docker/security-headers-frontend.conf /etc/nginx/snippets/security-headers.conf
COPY frontend/dist/ /usr/share/nginx/html/
EXPOSE 80
