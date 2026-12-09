const knex = require('../../../../config/db.js');

const CONCURRENCY = 10;
const BATCH_SIZE = 100;

const getAppImage = async (appleId) => {
  const response = await fetch(`https://itunes.apple.com/lookup?id=${appleId}`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  const app = data.results?.[0];

  return app?.artworkUrl512 || app?.artworkUrl100 || null;
};

const updateAppsImages = async () => {
  try {
    const apps = await knex('apps')
      .select('id', 'apple_id')
      .whereNotNull('apple_id')
      .whereNull('url_image');

    console.log(`Found ${apps.length} apps`);

    let updated = 0;
    let skipped = 0;
    let failed = 0;

    for (let i = 0; i < apps.length; i += BATCH_SIZE) {
      const batch = apps.slice(i, i + BATCH_SIZE);

      const results = await Promise.all(
        Array.from({ length: CONCURRENCY }, async (_, workerIndex) => {
          const workerApps = batch.filter(
            (_, index) => index % CONCURRENCY === workerIndex,
          );

          const workerResults = [];

          for (const app of workerApps) {
            try {
              const urlImage = await getAppImage(app.apple_id);

              if (urlImage) {
                workerResults.push({
                  id: app.id,
                  url_image: urlImage,
                });
              } else {
                skipped++;
              }
            } catch (error) {
              console.error(`Failed ${app.apple_id}: ${error.message}`);
              failed++;
            }
          }

          return workerResults;
        }),
      );

      const updates = results.flat();

      for (const app of updates) {
        await knex('apps')
          .where({ id: app.id })
          .update({ url_image: app.url_image });

        updated++;
      }

      console.log(
        `Progress: ${Math.min(i + BATCH_SIZE, apps.length)}/${
          apps.length
        } | Updated: ${updated} | Skipped: ${skipped} | Failed: ${failed}`,
      );

      // Small pause between batches
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    console.log('\nFinished!');
    console.log({ updated, skipped, failed });
  } catch (error) {
    console.error('Script error:', error);
  } finally {
    await knex.destroy();
  }
};

updateAppsImages();
