import('./server/src/index.js').catch((error) => {
  console.error(error.message);
  process.exit(1);
});
