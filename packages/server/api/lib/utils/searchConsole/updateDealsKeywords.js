/* eslint-disable no-await-in-loop */
/* eslint-disable no-restricted-syntax */
/* eslint-disable no-console */

const getSearchQueries = require('./useSearchConsoleApiTest.js');
const knex = require('../../../../config/db.js');
const generateSlug = require('../generateSlug.js');

async function updateDealsKeywords() {
  try {
    const results = await getSearchQueries(28, 'deals');

    console.log(`Fetched ${results.length} deals keywords`);

    let processed = 0;

    for (const item of results) {
      const title = item.query.trim();

      if (!title || !item.deal_id) continue;

      const slug = generateSlug(title);

      await knex('keywordsDeals')
        .insert({ title, slug })
        .onConflict('slug')
        .ignore();

      const keyword = await knex('keywordsDeals')
        .select('id')
        .where({ slug })
        .first();

      if (!keyword) continue;

      await knex('keywordsDealsDeals')
        .insert({
          keyword_id: keyword.id,
          deal_id: item.deal_id,
        })
        .onConflict(['keyword_id', 'deal_id'])
        .ignore();

      processed++;
    }

    console.log(`Processed ${processed} keyword/deal relationships`);
  } catch (error) {
    console.error('Code keywords update failed:', error);
  } finally {
    await knex.destroy();
  }
}

updateDealsKeywords();
