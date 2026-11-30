FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
COPY nutrition ./nutrition
# the SQLite database lives in a volume at /data, owned by the unprivileged node user
# code stays owned by root and read-only for the app user, whatever permissions it was copied with
RUN chmod -R a+rX,go-w /app && mkdir -p /data && chown node:node /data
USER node
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD node -e "fetch('http://127.0.0.1:8090/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/index.js"]
