/* eslint-disable guard-for-in */
/* eslint-disable no-restricted-syntax */
/* eslint-disable no-promise-executor-return */
/* eslint-disable one-var */
/* eslint-disable no-console */
/* eslint-disable import/no-extraneous-dependencies */
/* TODO: This is an example controller to illustrate a server side controller.
Can be deleted as soon as the first real controller is added. */
require('dotenv').config();
const generateSlug = require('../lib/utils/generateSlug');
const { normalizeUrl } = require('../lib/utils/normalizeUrl');

const knex = require('../../config/db');
const HttpError = require('../lib/utils/http-error');
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // make sure this is set in your .env
});

const getOppositeOrderDirection = (direction) => {
  let lastItemDirection;
  if (direction === 'asc') {
    lastItemDirection = 'desc';
  } else if (direction === 'desc') {
    lastItemDirection = 'asc';
  }
  return lastItemDirection;
};

function toMySQLTimestamp(datetimeStr) {
  if (!datetimeStr) return null;
  const d = new Date(datetimeStr);
  return d.toISOString().slice(0, 19).replace('T', ' '); // "YYYY-MM-DD HH:MM:SS"
}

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
  const existing = await knex('tags').where({ slug }).first();
  return !!existing;
}

// Helper: ensure the slug is unique by checking the DB
async function ensureUniqueSlugItems(baseSlug, table) {
  let slug = baseSlug;
  let counter = 1;

  // eslint-disable-next-line no-await-in-loop
  while (await slugExistsItems(slug, table)) {
    const suffix = `-${counter}`;
    const maxBaseLength = 200 - suffix.length;
    slug = `${baseSlug.slice(0, maxBaseLength)}${suffix}`;
    counter += 1;
  }

  return slug;
}

// Helper: check if a slug already exists in the database
async function slugExistsItems(slug, table) {
  const existing = await knex(table).where({ slug }).first();
  return !!existing;
}

async function createItems(prompt, table) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 3000,
  });

  const string = completion.choices[0].message.content.trim();

  const array = string
    .split(',')
    .map((tag) => (typeof tag === 'string' ? tag.trim() : null))
    .filter(Boolean);

  const itemsIds = await Promise.all(
    array.map(async (item) => {
      const existing = await knex(table)
        .whereRaw('LOWER(title) = ?', [item.toLowerCase()])
        .first();

      if (existing) {
        return existing.id;
      }

      const baseSlug = generateSlug(item);
      const uniqueSlug = await ensureUniqueSlugItems(baseSlug, table);

      const [itemId] = await knex(table).insert({
        title: item,
        slug: uniqueSlug,
      }); // just use the ID
      return itemId;
    }),
  );
  return itemsIds;
}

function safeJsonParse(text) {
  try {
    // Remove ```json or ``` and trailing ```
    const cleaned = text.replace(/```json\s*|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('Failed to parse JSON from OpenAI:', err, text);
    return null;
  }
}

async function useChatGptForData(prompt) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
    });

    const rawText = completion.choices[0].message.content;
    const data = safeJsonParse(rawText) || {}; // ✅ parse safely

    return data;
  } catch (error) {
    console.error('OpenAI API error:', error);
    return {}; // fallback if API call fails
  }
}

const getCodesAll = async () => {
  try {
    const codes = knex('codes')
      .select(
        'codes.*',
        'deals.title as dealTitle',
        'apps.title as appTitle',
        'apps.id as appId',
        'apps.topic_id as topic_id',
        'apps.description as appDescription',
        'apps.url as appUrl',
        'apps.url_image as appUrlImage',
        'topics.title as topicTitle',
        'topics.category_id as category_id',
        'categories.title as categoryTitle',
      )
      .join('deals', 'codes.deal_id', '=', 'deals.id')
      .join('apps', 'deals.app_id', '=', 'apps.id')
      .join('topics', 'apps.topic_id', '=', 'topics.id')
      .join('categories', 'topics.category_id', '=', 'categories.id');
    return codes;
  } catch (error) {
    return error.message;
  }
};

const getCodesByDeal = async (deal) => {
  try {
    const apps = knex('codes')
      .select(
        'codes.*',
        'deals.id as dealId',
        'deals.title as dealTitle',
        'users.full_name as userFullName',
        'apps.title as appTitle',
        'apps.id as appId',
        'apps.topic_id as topic_id',
        'apps.description as appDescription',
        'apps.url as appUrl',
        'apps.url_image as appUrlImage',
        'topics.title as topicTitle',
        'topics.category_id as category_id',
        'categories.title as categoryTitle',
      )
      .join('deals', 'codes.deal_id', '=', 'deals.id')
      .join('users', 'codes.user_id', '=', 'users.id')
      .join('apps', 'deals.app_id', '=', 'apps.id')
      .join('topics', 'apps.topic_id', '=', 'topics.id')
      .join('categories', 'topics.category_id', '=', 'categories.id')
      .where({
        'deals.id': deal,
      })
      .orderBy('id', 'desc');
    return apps;
  } catch (error) {
    return error.message;
  }
};

const pricingFiltersMap = {
  free: (qb) => qb.orWhere('codes.pricing_free', true),
  freemium: (qb) => qb.orWhere('codes.pricing_freemium', true),
  'ios-paid': (qb) => qb.orWhere('codes.pricing_ios_code_paid', true),
  'ios-free': (qb) => qb.orWhere('codes.pricing_ios_code_free', true),
  subscription: (qb) => qb.orWhere('codes.pricing_subscription', true),
  'one-time': (qb) => qb.orWhere('codes.pricing_one_time', true),
  trial: (qb) => qb.orWhere('codes.pricing_trial_available', true),
};

const platformsFiltersMap = {
  'browser-extension': (qb) => qb.orWhereNotNull('codes.url_chrome_extension'),
  ios: (qb) => qb.orWhereNotNull('codes.ios'),
  android: (qb) => qb.orWhereNotNull('codes.url_google_play_store'),
  windows: (qb) => qb.orWhereNotNull('codes.url_windows'),
  mac: (qb) => qb.orWhereNotNull('codes.url_mac'),
};

const socialMediaFiltersMap = {
  twitter: (qb) => qb.orWhereNotNull('codes.url_x'),
  discord: (qb) => qb.orWhereNotNull('codes.url_discord'),
};

const otherFiltersMap = {
  'open-source': (qb) => qb.orWhere('codes.is_open_source', true),
  ai: (qb) => qb.orWhere('codes.is_ai_powered', true),
};

const getCodesBy = async (params) => {
  const {
    page = 0,
    column = 'id',
    direction = 'asc',
    categories,
    deals,
    apps,
    search,
    pricing,
    other,
    keywords,
  } = params;

  const lastItemDirection = direction === 'asc' ? 'desc' : 'asc';

  // --- Helper functions ---
  const applyMappedFilter = (qb, valueCSV, map) => {
    if (!valueCSV) return;
    const arr = valueCSV.split(',');
    qb.where(function () {
      arr.forEach((item) => {
        const fn = map[item];
        if (fn) fn(this);
      });
    });
  };

  const applyManyToManyFilter = (qb, valueCSV, joinTable, targetTable, key) => {
    if (!valueCSV) return;

    const arr = valueCSV.split(',');
    const foreignKey = foreignKeyMap[key];

    qb.whereIn('codes.id', function () {
      this.select(`${joinTable}.code_id`)
        .from(joinTable)
        .join(targetTable, `${joinTable}.${foreignKey}`, `${targetTable}.id`)
        .whereIn(`${targetTable}.slug`, arr);
    });
  };

  const tableMap = {
    keywords: 'keywordsCodes',
    // tags: 'tags',
    // highlights: 'highlights',
    // userTypes: 'userTypes',
    // occasions: 'occasions',
    // useCases: 'useCases',
  };

  const foreignKeyMap = {
    keywords: 'keyword_id',
    // tags: 'tag_id',
    // highlights: 'highlight_id',
    // userTypes: 'userType_id',
    // occasions: 'occasion_id',
    // useCases: 'useCase_id',
  };

  const joinMap = {
    keywords: 'keywordsCodesCodes',
    // tags: 'tagsCodes',
    // highlights: 'highlightsCodes',
    // userTypes: 'userTypesCodes',
    // occasions: 'occasionsCodes',
    // useCases: 'useCasesCodes',
  };

  try {
    // --- Base query ---
    const getModel = () => {
      return knex('codes')
        .select(
          'codes.*',
          'deals.title as dealTitle',
          'categories.title as categoryTitle',
          'categories.slug as categorySlug',
          'topics.title as topicTitle',
          'topics.slug as topicSlug',
          'apps.url_image as appUrlImage',
          //     knex.raw(`(
          //   SELECT COUNT(*)
          //   FROM favorites
          //   WHERE favorites.code_id = codes.id
          // ) as favoritesCount`),

          knex.raw(`(
        SELECT COUNT(*)
        FROM positiveLikes
        WHERE positiveLikes.code_id = codes.id
      ) as ratingsCount`),
        )
        .join('deals', 'codes.deal_id', '=', 'deals.id')
        .join('apps', 'deals.app_id', '=', 'apps.id')
        .join('topics', 'apps.topic_id', '=', 'topics.id')
        .join('categories', 'topics.category_id', '=', 'categories.id')
        .modify((qb) => {
          // --- Simple filters ---
          if (categories) qb.whereIn('categories.slug', categories.split(','));
          if (apps) qb.whereIn('apps.slug', apps.split(','));
          if (deals) qb.whereIn('deals.slug', deals.split(','));
          applyMappedFilter(qb, pricing, pricingFiltersMap);
          applyMappedFilter(qb, other, otherFiltersMap);

          // --- Search ---
          if (search) {
            const arr = search.split(',');
            qb.where(function () {
              arr.forEach((term) => {
                this.orwhere('codes.description', 'like', `%${term}%`)
                  .orWhere('codes.title', 'like', `%${term}%`)
                  .orWhere('deals.description', 'like', `%${term}%`)
                  .orWhere('apps.description', 'like', `%${term}%`);
              });
            });
          }

          // --- Many-to-many filters ---
          const manyToMany = {
            keywords,
            // tags,
            // highlights,
            // useCases,
          };
          for (const key in manyToMany) {
            applyManyToManyFilter(
              qb,
              manyToMany[key],
              joinMap[key],
              tableMap[key],
              key,
            );
          }
        });
    };

    // --- Sorting ---
    const applySorting = (qb, col, dir) => {
      console.log('SORTING:', { col, dir });
      if (col === 'highestRated') qb.orderBy('ratingsCount', dir);
      // else if (col === 'mostBookmarked') qb.orderBy('favoritesCount', dir);
      else qb.orderBy(`codes.${col}`, dir);
    };

    const baseQuery = getModel();
    console.log({ column, direction });

    // --- Data query ---
    const dataQuery = baseQuery
      .clone()
      .modify((qb) => applySorting(qb, column, direction))
      .offset(page * 10)
      .limit(10);

    // --- Last item for pagination ---
    const lastQuery = baseQuery
      .clone()
      .modify((qb) => applySorting(qb, column, lastItemDirection))
      .limit(1);

    const data = await dataQuery;
    const lastItem = await lastQuery;

    return { lastItem: lastItem[0], data };
  } catch (error) {
    return error.message;
  }
};

// Get codes by id
const getCodeById = async (id) => {
  if (!id) {
    throw new HttpError('No id', 400);
  }
  try {
    const code = await knex('codes')
      .select(
        'codes.*',
        'deals.title as dealTitle',
        'deals.title_code as dealTitleCode',
        'deals.description as dealDescription',
        'deals.description_how_to_redeem as dealDescriptionHowToRedeem',
        'deals.slug as dealSlug',
        'apps.title as appTitle',
        'apps.id as appId',
        'apps.description as appDescription',
        'apps.topic_id as topic_id',
        'apps.apple_id as appAppleId',
        'apps.url as appUrl',
        'apps.url_image as appUrlImage',
        'apps.url_app_store as appUrlAppStore',
        'apps.url_google_play_store as appUrlGooglePlayStore',
        'apps.slug as appSlug',
        'topics.title as topicTitle',
        'topics.category_id as category_id',
        'categories.title as categoryTitle',
        'categories.slug as categorySlug',
      )
      .join('deals', 'codes.deal_id', '=', 'deals.id')
      .join('apps', 'deals.app_id', '=', 'apps.id')
      .join('topics', 'apps.topic_id', '=', 'topics.id')
      .join('categories', 'topics.category_id', '=', 'categories.id')
      .where({ 'codes.id': id });
    if (code.length === 0) {
      throw new HttpError(`incorrect entry with the slug of ${id}`, 404);
    }
    return code;
  } catch (error) {
    return error.message;
  }
};

// post
const createCode = async (token, body) => {
  try {
    const userUid = token.split(' ')[1];

    const user = (await knex('users').where({ uid: userUid }))[0];
    if (!user) {
      throw new HttpError('Error - user not found', 401);
    }

    const codesByUser = (
      await knex('codes').where({ user_id: user.id }).count('codes.id AS count')
    )[0];

    if (codesByUser.count >= 5) {
      throw new HttpError('Error - too many codes added by user', 404);
    }

    const existing = await knex('codes')
      .whereRaw('LOWER(title) = ?', [body.title.toLowerCase()])
      .andWhere('deal_id', body.deal_id)
      .first();

    if (existing) {
      throw new HttpError('Error - code already exists', 404);
    }

    await knex('codes').insert({
      title: body.title,
      description: body.description,
      url: body.url,
      deal_id: body.deal_id,
      user_id: user.id,
    });
    return {
      successful: true,
    };
  } catch (error) {
    return error.message;
  }
};

const createCodeNode = async (token, body) => {
  try {
    const userUid = token.split(' ')[1];
    const user = (await knex('users').where({ uid: userUid }))[0];
    if (!user) {
      throw new HttpError('User not found', 401);
    }

    if (!body.deal_id) {
      throw new HttpError('No deal_id', 401);
    }

    const existing = await knex('codes')
      .whereRaw('LOWER(title) = ?', [body.title.toLowerCase()])
      .andWhere('deal_id', body.deal_id)
      .first();

    if (existing) {
      return {
        successful: true,
        existing: true,
        codeId: existing.id,
        codeTitle: body.title,
      };
    }

    const [codeId] = await knex('codes').insert({
      title: body.title,
      url: body.url,
      deal_id: body.deal_id,
      user_id: user.id,
    });

    return {
      successful: true,
      codeId,
      codeTitle: body.title,
    };
  } catch (error) {
    return error.message;
  }
};

module.exports = {
  getCodesByDeal,
  getCodesBy,
  getCodeById,
  getCodesAll,
  createCode,
  createCodeNode,
};
