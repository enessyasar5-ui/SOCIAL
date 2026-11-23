# Frontend: dist host'ta derlenir (cd frontend; npx vite build), nginx sunar ve /api,/ws'i backend'e aktarir.
FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY frontend/dist/ /usr/share/nginx/html/
EXPOSE 80
