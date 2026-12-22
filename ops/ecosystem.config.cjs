// pm2 config for the API on C2. Started by ops/labs-deploy as the labs-deploy user.
// /datadisk/labs/current is a symlink to the release being served.
module.exports = {
  apps: [
    {
      name: 'labs-api',
      script: '/datadisk/labs/current/server/api.mjs',
      node_args: '--env-file=/home/labs-deploy/.config/labs.env',
      env: { NODE_ENV: 'production', HOST: '127.0.0.1', PORT: '3020' },
      max_memory_restart: '300M',
      time: true,
    },
  ],
}
