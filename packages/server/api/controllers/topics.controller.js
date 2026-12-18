/* TODO: This is an example controller to illustrate a server side controller.
Can be deleted as soon as the first real controller is added. */

const knex = require('../../config/db');
const HttpError = require('../lib/utils/http-error');
const generateSlug = require('../lib/utils/generateSlug');

// Helper: ensure the slug is unique by checking the DB
async function ensureUniqueSlug(baseSlug) {
  let slug = baseSlug;
  let counter = 1;

  // eslint-disable-next-line no-await-in-loop
  while (await slugExists(slug)) {
    const suffix = `-${counter}`;
    const maxBaseLength = 200 - suffix.length;
    slug = `${baseSlug.slice(0, maxBaseLength)}${suffix}`;
    counter += 1;
  }

  return slug;
}

// Helper: check if a slug already exists in the database
async function slugExists(slug) {
  const existing = await knex('topics').where({ slug }).first();
  return !!existing;
}

/* Get all topics */
const getTopics = async () => {
  try {
    const topics = await knex('topics')
      .select(
        'topics.id as id',
        'topics.title as title',
        'topics.category_id as categoryId',
        'categories.title as categoryTitle',
      )
      .distinct('topics.id')
      .join('categories', 'topics.category_id', '=', 'categories.id')
      .join('apps', 'apps.topic_id', '=', 'topics.id')
      .join('deals', 'deals.app_id', '=', 'apps.id');
    return topics;
  } catch (error) {
    return error.message;
  }
};

// Get topics by Category
const getTopicsByCategory = async (category) => {
  try {
    const topics = await knex('topics').where({ category_id: category });
    return topics;
  } catch (error) {
    return error.message;
  }
};

const createTopic = async (token, body) => {
  try {
    const userUid = token.split(' ')[1];
    const user = (await knex('users').where({ uid: userUid }))[0];
    if (!user) {
      throw new HttpError('User not found', 401);
    }

    // Optional: check for existing author
    const existing = await knex('topics')
      .whereRaw('LOWER(title) = ?', [body.title.toLowerCase()])
      .first();

    if (existing) {
      return {
        successful: true,
        existing: true,
        topicId: existing.id,
        topicTitle: body.title,
      };
    }

    const baseSlug = generateSlug(body.title);
    const uniqueSlug = await ensureUniqueSlug(baseSlug);

    // const existingCategory = await knex('categories')
    //   .whereRaw('LOWER(title) = ?', [body.categoryTitle.toLowerCase()])
    //   .first();

    // let categoryId;

    // if (existingCategory) {
    //   categoryId = existingCategory.id;
    // } else {
    //   const [newCategory] = await knex('categories').insert({
    //     title: body.categoryTitle,
    //   });
    //   categoryId = newCategory;
    // }

    const [topicId] = await knex('topics').insert({
      title: body.title,
      category_id: body.category_id,
      slug: uniqueSlug,
    });

    return {
      successful: true,
      topicId,
      topicTitle: body.title,
    };
  } catch (error) {
    return error.message;
  }
};

module.exports = {
  getTopics,
  getTopicsByCategory,
  createTopic,
};
