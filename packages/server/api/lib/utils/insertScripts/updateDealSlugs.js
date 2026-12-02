const knex = require('../../../../config/db.js');
const generateSlug = require('../../utils/generateSlug');

// Check if slug already exists
async function slugExists(slug) {
  const existing = await knex('deals').where({ slug }).first();

  return !!existing;
}

// Ensure slug is unique
async function ensureUniqueSlug(baseSlug) {
  let slug = baseSlug;
  let counter = 1;

  while (await slugExists(slug)) {
    const suffix = `-${counter}`;
    const maxBaseLength = 200 - suffix.length;
    slug = `${baseSlug.slice(0, maxBaseLength)}${suffix}`;
    counter += 1;
  }

  return slug;
}

async function updateDealSlugs() {
  try {
    const deals = await knex('deals').select('id', 'title').whereNull('slug');

    console.log(`Found ${deals.length} deals without slugs`);

    for (const deal of deals) {
      const baseSlug = generateSlug(deal.title);
      const uniqueSlug = await ensureUniqueSlug(baseSlug);

      await knex('deals').where({ id: deal.id }).update({ slug: uniqueSlug });

      console.log(`Updated deal ${deal.id}: ${uniqueSlug}`);
    }

    console.log('Finished updating deal slugs');
  } catch (error) {
    console.error('Error updating deal slugs:', error);
  } finally {
    await knex.destroy();
  }
}

updateDealSlugs();
