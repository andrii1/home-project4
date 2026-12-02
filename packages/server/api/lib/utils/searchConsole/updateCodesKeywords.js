/* eslint-disable no-await-in-loop */
/* eslint-disable no-restricted-syntax */
/* eslint-disable no-console */

const getSearchQueries = require('./useSearchConsoleApiTest.js');
const knex = require('../../../../config/db.js');
const generateSlug = require('../generateSlug.js');

async function updateCodesKeywords() {
  try {
    const results = await getSearchQueries(28, 'codes');

    console.log(`Fetched ${results.length} code keywords`);

    let processed = 0;

    for (const item of results) {
      const title = item.query.trim();

      if (!title || !item.code_id) continue;

      const slug = generateSlug(title);

      await knex('keywordsCodes')
        .insert({ title, slug })
        .onConflict('slug')
        .ignore();

      const keyword = await knex('keywordsCodes')
        .select('id')
        .where({ slug })
        .first();

      if (!keyword) continue;

      await knex('keywordsCodesCodes')
        .insert({
          keyword_id: keyword.id,
          code_id: item.code_id,
        })
        .onConflict(['keyword_id', 'code_id'])
        .ignore();

      processed++;
    }

    console.log(`Processed ${processed} keyword/code relationships`);
  } catch (error) {
    console.error('Code keywords update failed:', error);
  } finally {
    await knex.destroy();
  }
}

updateCodesKeywords();
