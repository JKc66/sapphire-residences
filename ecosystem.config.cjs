module.exports = {
  apps: [
    {
      name: 'sapphire-web',
      script: 'server.js',
      interpreter: 'bun',
      cwd: '/home/ubuntu/sapphire-residences',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
