const knex = require('../../../../config/db.js');
const generateSlug = require('../../utils/generateSlug');

// Check if slug already exists
async function slugExists(slug) {
  const existing = await knex('apps').where({ slug }).first();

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
    const apps = await knex('apps').select('id', 'title').whereNull('slug');

    console.log(`Found ${apps.length} apps without slugs`);

    for (const app of apps) {
      const baseSlug = generateSlug(app.title);
      const uniqueSlug = await ensureUniqueSlug(baseSlug);

      await knex('apps').where({ id: app.id }).update({ slug: uniqueSlug });

      console.log(`Updated app ${app.id}: ${uniqueSlug}`);
    }

    console.log('Finished updating app slugs');
  } catch (error) {
    console.error('Error updating app slugs:', error);
  } finally {
    await knex.destroy();
  }
}

updateDealSlugs();
