# One small box with the app inside. Built by GitHub, see .github/workflows.
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NODE_OPTIONS=--disable-warning=ExperimentalWarning PORT=3010 DATA_DIR=/data BACKUP_DIR=/backups TZ=Europe/London
RUN mkdir -p /data /backups
COPY package.json server.mjs ./
COPY lib ./lib
COPY public ./public
EXPOSE 3010
HEALTHCHECK --interval=1m --timeout=5s --start-period=10s \
	CMD node -e "fetch('http://localhost:3010/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
