const knex = require('../../../../config/db.js');
const generateSlug = require('../../utils/generateSlug');

const updateCategorySlugs = async () => {
  try {
    const categories = await knex('categories').select('id', 'title');

    for (const category of categories) {
      const slug = generateSlug(category.title);

      await knex('categories').where({ id: category.id }).update({ slug });

      console.log(`Updated category ${category.id}: ${slug}`);
    }

    console.log('Category slugs updated successfully!');
  } catch (error) {
    console.error('Error updating category slugs:', error);
  } finally {
    await knex.destroy();
  }
};

updateCategorySlugs();
