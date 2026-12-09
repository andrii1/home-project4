const knex = require('../../../../config/db.js');
const generateSlug = require('../generateSlug.js');

// Check if slug already exists
async function slugExists(slug) {
  const existing = await knex('topics').where({ slug }).first();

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
    const topics = await knex('topics').select('id', 'title').whereNull('slug');

    console.log(`Found ${topics.length} topics without slugs`);

    for (const topic of topics) {
      const baseSlug = generateSlug(topic.title);
      const uniqueSlug = await ensureUniqueSlug(baseSlug);

      await knex('topics').where({ id: topic.id }).update({ slug: uniqueSlug });

      console.log(`Updated topic ${topic.id}: ${uniqueSlug}`);
    }

    console.log('Finished updating topic slugs');
  } catch (error) {
    console.error('Error updating topic slugs:', error);
  } finally {
    await knex.destroy();
  }
}

updateDealSlugs();
