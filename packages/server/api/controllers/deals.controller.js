/* eslint-disable guard-for-in */
/* eslint-disable no-restricted-syntax */
/* eslint-disable no-promise-executor-return */
/* eslint-disable one-var */
/* eslint-disable no-console */
/* eslint-disable import/no-extraneous-dependencies */
/* TODO: This is an example controller to illustrate a server side controller.
Can be deleted as soon as the first real controller is added. */
require('dotenv').config();
console.log('Deals controller OpenAI key:', {
  exists: !!process.env.OPENAI_API_KEY,
  length: process.env.OPENAI_API_KEY?.length,
  prefix: process.env.OPENAI_API_KEY?.slice(0, 8),
  suffix: process.env.OPENAI_API_KEY?.slice(-8),
});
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

const getDealsAll = async () => {
  try {
    const deals = knex('deals')
      .select(
        'deals.*',
        'apps.title as appTitle',
        'apps.topic_id as topic_id',
        'apps.description as appDescription',
        'apps.url as appUrl',
        'apps.apple_id as appAppleId',
        'apps.url_image as appUrlImage',
        'topics.title as topicTitle',
        'topics.category_id as category_id',
        'categories.title as categoryTitle',
      )
      .join('apps', 'deals.app_id', '=', 'apps.id')
      .join('topics', 'apps.topic_id', '=', 'topics.id')
      .join('categories', 'topics.category_id', '=', 'categories.id');
    return deals;
  } catch (error) {
    return error.message;
  }
};

const pricingFiltersMap = {
  free: (qb) => qb.orWhere('deals.pricing_free', true),
  freemium: (qb) => qb.orWhere('deals.pricing_freemium', true),
  'ios-paid': (qb) => qb.orWhere('deals.pricing_ios_deal_paid', true),
  'ios-free': (qb) => qb.orWhere('deals.pricing_ios_deal_free', true),
  subscription: (qb) => qb.orWhere('deals.pricing_subscription', true),
  'one-time': (qb) => qb.orWhere('deals.pricing_one_time', true),
  trial: (qb) => qb.orWhere('deals.pricing_trial_available', true),
};

const platformsFiltersMap = {
  'browser-extension': (qb) => qb.orWhereNotNull('deals.url_chrome_extension'),
  ios: (qb) => qb.orWhereNotNull('deals.dealle_id'),
  android: (qb) => qb.orWhereNotNull('deals.url_google_play_store'),
  windows: (qb) => qb.orWhereNotNull('deals.url_windows'),
  mac: (qb) => qb.orWhereNotNull('deals.url_mac'),
};

const socialMediaFiltersMap = {
  twitter: (qb) => qb.orWhereNotNull('deals.url_x'),
  discord: (qb) => qb.orWhereNotNull('deals.url_discord'),
};

const otherFiltersMap = {
  'open-source': (qb) => qb.orWhere('deals.is_open_source', true),
  ai: (qb) => qb.orWhere('deals.is_ai_powered', true),
};

const getDealsBy = async (params) => {
  const {
    page = 0,
    column = 'id',
    direction = 'asc',
    categories,
    topics,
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

    qb.whereIn('deals.id', function () {
      this.select(`${joinTable}.deal_id`)
        .from(joinTable)
        .join(targetTable, `${joinTable}.${foreignKey}`, `${targetTable}.id`)
        .whereIn(`${targetTable}.slug`, arr);
    });
  };

  const tableMap = {
    keywords: 'keywordsDeals',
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
    keywords: 'keywordsDealsDeals',
    // tags: 'tagsDeals',
    // highlights: 'highlightsDeals',
    // userTypes: 'userTypesDeals',
    // occasions: 'occasionsDeals',
    // useCases: 'useCasesDeals',
  };

  try {
    // --- Base query ---
    const getModel = () => {
      return knex('deals')
        .select(
          'deals.*',
          'categories.title as categoryTitle',
          'categories.slug as categorySlug',
          'topics.title as topicTitle',
          'topics.slug as topicSlug',
          'apps.url_image as appUrlImage',
          knex.raw(`(
        SELECT COUNT(*)
        FROM favorites
        WHERE favorites.deal_id = deals.id
      ) as favoritesCount`),

          knex.raw(`(
        SELECT COUNT(*)
        FROM ratings
        WHERE ratings.deal_id = deals.id
      ) as ratingsCount`),
        )
        .join('apps', 'deals.app_id', '=', 'apps.id')
        .join('topics', 'apps.topic_id', '=', 'topics.id')
        .join('categories', 'topics.category_id', '=', 'categories.id')
        .modify((qb) => {
          // --- Simple filters ---
          if (categories) qb.whereIn('categories.slug', categories.split(','));
          if (topics) qb.whereIn('topics.slug', topics.split(','));
          if (apps) qb.whereIn('apps.slug', apps.split(','));
          applyMappedFilter(qb, pricing, pricingFiltersMap);
          applyMappedFilter(qb, other, otherFiltersMap);

          // --- Search ---
          if (search) {
            const arr = search.split(',');
            qb.where(function () {
              arr.forEach((term) => {
                this.orwhere('deals.description', 'like', `%${term}%`)
                  .orWhere('deals.description_long', 'like', `%${term}%`)
                  .orWhere('deals.title', 'like', `%${term}%`)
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
      else if (col === 'mostBookmarked') qb.orderBy('favoritesCount', dir);
      else qb.orderBy(`deals.${col}`, dir);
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

// Get deals by id
const getDealById = async (slug) => {
  if (!slug) {
    throw new HttpError('No slug', 400);
  }
  try {
    const deal = await knex('deals')
      .select(
        'deals.*',
        'apps.title as appTitle',
        'apps.description as appDescription',
        'apps.topic_id as topic_id',
        'apps.apple_id as appAppleId',
        'apps.url as appUrl',
        'apps.url_image as appUrlImage',
        'apps.url_app_store as appUrlAppStore',
        'apps.url_google_play_store as appUrlGooglePlayStore',
        'apps.slug as appSlug',
        'apps.url_image as appUrlImage',
        'topics.title as topicTitle',
        'topics.category_id as category_id',
        'categories.title as categoryTitle',
        'categories.slug as categorySlug',
      )
      .join('apps', 'deals.app_id', '=', 'apps.id')
      .join('topics', 'apps.topic_id', '=', 'topics.id')
      .join('categories', 'topics.category_id', '=', 'categories.id')
      .where('deals.slug', slug);
    if (deal.length === 0) {
      throw new HttpError(`incorrect entry with the slug of ${slug}`, 404);
    }
    return deal;
  } catch (error) {
    return error.message;
  }
};

// post
const createDeal = async (token, body) => {
  try {
    const userUid = token.split(' ')[1];
    const user = (await knex('users').where({ uid: userUid }))[0];
    if (!user) {
      throw new HttpError('User not found', 401);
    }

    const baseSlug = generateSlug(body.title);
    const uniqueSlug = await ensureUniqueSlug(baseSlug);

    await knex('deals').insert({
      title: body.title,
      slug: uniqueSlug,
      description: body.description,
      topic_id: body.topic_id,
      user_id: user.id,
    });
    return {
      successful: true,
    };
  } catch (error) {
    return error.message;
  }
};

const createDealNode = async (token, body) => {
  try {
    const userUid = token.split(' ')[1];
    const user = (await knex('users').where({ uid: userUid }))[0];
    if (!user) throw new HttpError('User not found', 401);

    // === Check for existing deals ===

    const existingDeal = await knex('deals')
      .whereRaw('LOWER(title) = ?', [body.title.toLowerCase()])
      .orWhere('app_id', body.app_id)
      .first();

    if (existingDeal)
      return {
        successful: true,
        existing: true,
        dealId: existingDeal.id,
        dealTitle: body.title,
      };

    let appTitle;
    if (body.apple_id) {
      const existingApp = await knex('apps')
        .whereRaw('LOWER(apple_id) = ?', [String(body.apple_id).toLowerCase()])
        .first();
      appTitle = existingApp.title;
    } else {
      const normalizedUrl = normalizeUrl(body.url);
      const existingApp = await knex('apps')
        .where({ url: normalizedUrl })
        .first();
      appTitle = existingApp.title;
    }

    // === Tags ===
    // const promptTags = `Create 3-5 niche, detailed, long tail tags for this deal: "${
    //   body.title
    // }"${
    //   body.url ? ` with link ${body.url}` : ''
    // }. Tag should be without hashtag, multiple words allowed, and not contain 'deal'. Return tags separated by comma.`;
    // const tagsString = (
    //   await openai.chat.completions.create({
    //     model: 'gpt-4o-mini',
    //     messages: [{ role: 'user', content: promptTags }],
    //     temperature: 0.7,
    //     max_tokens: 3000,
    //   })
    // ).choices[0].message.content.trim();

    // const tagsArray = tagsString
    //   .split(',')
    //   .map((t) => t.trim())
    //   .filter(Boolean);
    // if (body.tag) tagsArray.push(body.tag);

    // const tagIds = await Promise.all(
    //   tagsArray.map(async (tag) => {
    //     const existingTag = await knex('tags')
    //       .whereRaw('LOWER(title) = ?', [tag.toLowerCase()])
    //       .first();
    //     if (existingTag) return existingTag.id;
    //     const uniqueSlug = await ensureUniqueSlug(generateSlug(tag));
    //     const [tagId] = await knex('tags').insert({
    //       title: tag,
    //       slug: uniqueSlug,
    //     });
    //     return tagId;
    //   }),
    // );

    // === Prepare deal info ===

    // const completion = await openai.chat.completions.create({
    //   model: 'gpt-4o-mini',
    //   messages: [
    //     {
    //       role: 'user',
    //       content: `Write a short, engaging description for deal "${
    //         body.title
    //       }".${
    //         body.url ? ` Here is a link ${body.url} for reference` : ''
    //       }. Do not include link in description.`,
    //     },
    //   ],
    //   temperature: 0.7,
    //   max_tokens: 3000,
    // });
    // const description = completion.choices[0].message.content.trim();

    try {
      const test = await openai.models.list();
      console.log('OpenAI authentication successful');
    } catch (error) {
      console.error(
        'OpenAI authentication failed:',
        error.status,
        error.message,
      );
    }

    const completionMetaDescription = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Write a short, engaging meta description SEO for deal "${
            body.title
          }"${
            body.url ? ` ,here is a link ${body.url} for reference only` : ''
          }. Do not include link in description. Maximum 150 characters.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 3000,
    });
    const metaDescription =
      completionMetaDescription.choices[0].message.content.trim();

    //     // === Pricing + Attributes ===

    //     const [pricingData, attributesData, faqData] = await Promise.all([
    //       useChatGptForData(
    //         `Given the deal "${body.title}"${
    //           dealUrl ? ` with website ${dealUrl}` : ''
    //         }${
    //           description ? ` and description: \"${description}\"` : ''
    //         }, determine its pricing model.

    // Return JSON with keys:
    // {
    //   "pricing_freemium": true/false,
    //   "pricing_subscription": true/false,
    //   "pricing_one_time": true/false,
    //   "pricing_trial_available": true/false,
    //   "pricing_details": "short human-readable text about pricing, e.g. '$9/mo or $89/year'",
    //   "pricing_url": "official pricing page URL if available, otherwise null",
    //   "pricing_free": true/false
    // }

    // Respond ONLY with valid JSON.`,
    //       ),

    //       useChatGptForData(
    //         `Based on the deal "${body.title}"${
    //           dealUrl ? ` with website ${dealUrl}` : ''
    //         }${
    //           description ? ` and description: \"${description}\"` : ''
    //         }, determine if:

    // Return JSON with keys:
    // {
    //   "is_ai_powered": true/false,
    //   "is_open_source": true/false,
    //   "url_chrome_extension": url for browser extension (if available),
    //   "url_google_play_store": url for android deal (if available),
    //   "url_windows": url for windows deal (if available),
    //   "url_mac": url for mac deal (if available),
    //   "url_x": url for X/twitter account (if available),
    //   "url_discord": url for discord account (if available),
    //   "url_fb": url for Facebook account (if available),
    //   "url_linkedin": url for linkedin account (if available),
    //   "e-mail": e-mail (if available, can be support e-mail),
    // }

    // Respond ONLY with valid JSON.`,
    //       ),

    //       useChatGptForData(
    //         `Based on the deal "${body.title}"${
    //           dealUrl ? ` with website ${dealUrl}` : ''
    //         }${
    //           description ? ` and description: \"${description}\"` : ''
    //         }, determine if:

    // - How to create an account in deal "${body.title}".
    // - How to delete an account in deal "${body.title}".
    // - How to contact support in deal "${body.title}".
    // - How to cancel subscription for deal "${body.title}".
    // - How to change profile picture in deal "${body.title}".
    // - How to log in "${body.title}".
    // - How to log out "${body.title}".
    // - Is deal "${body.title}" on Android?
    // - Deal "${body.title}" doesn't work? Any common bugs? How to solve them?
    // - Is deal "${body.title}" safe to use? Is it legit or scammy?
    // - Can you make money with deal "${body.title}"?
    // - Does it make sense to upgrade in deal "${
    //           body.title
    //         }"? What are main highlights of premium version.
    // - Can you use deal "${
    //           body.title
    //         }" for free? Any ways to credits/coins for free? Either via promos, invite codes, completing tasks, etc.
    // - How to use "${body.title}"? Longer description.

    // Return JSON with keys:
    // {
    //     "faq_create_account": answer,
    //     "faq_delete_account": answer,
    //     "faq_contact_support": answer,
    //     "faq_cancel_subscription": answer,
    //     "faq_change_profile_picture": answer,
    //     "faq_log_in": answer,
    //     "faq_log_out": answer,
    //     "faq_is_deal_on_android": answer,
    //     "faq_deal_doesnt_work_bugs": answer,
    //     "faq_is_safe_to_use": answer,
    //     "faq_how_to_make_money": answer,
    //     "faq_should_you_upgrade": answer,
    //     "faq_can_use_for_free": answer,
    //     "description_how_to_use": answer,

    // }

    // Respond ONLY with valid JSON.`,
    //       ),
    //     ]);

    const baseSlug = generateSlug(body.title);
    const uniqueSlug = await ensureUniqueSlugItems(baseSlug, 'deals');

    const [descriptionData] = await Promise.all([
      useChatGptForData(`
Given deal "${body.title}" for app "${appTitle}".

Return JSON with keys:
{
  "description_how_to_redeem": "write a short guide how to redeem this deal either in app or website"
}

Respond ONLY with valid JSON.
  `),
    ]);

    // === Insert deal ===

    const [dealId] = await knex('deals').insert({
      title: body.title,
      slug: uniqueSlug,
      app_id: body.app_id,
      user_id: user.id,
      description: body.description,
      meta_description: metaDescription,
      ...descriptionData,
    });

    // === Prompt builder ===
    // const buildPrompt = (type, title, url, descriptionParam, quantity) => {
    //   const examples = {
    //     highlights:
    //       'E.g. Durable waterproof design, multi-device compatibility',
    //     useCases: 'E.g. Efficient power delivery, organized device management',
    //   };

    //   let base = `for this deal: \"${title}\"`;
    //   if (url) base += ` with website ${url}`;
    //   if (descriptionParam) base += ` and description: \"${descriptionParam}\"`;

    //   return `Create niche, detailed, long tail ${type} ${base}. ${
    //     examples[type]
    //   }. ${capitalize(
    //     type,
    //   )} should be without hashtag, can be multiple words. Maximum ${quantity} ${type}. Return ${type} separated by comma.`;
    // };

    // // === Highlights, UserTypes, Occasions, UseCases, Industries ===
    // const highlightsIds = await createItems(
    //   buildPrompt('highlights', body.title, body.url, description, '5'),
    //   'highlights',
    // );
    // const useCasesIds = await createItems(
    //   buildPrompt('useCases', body.title, body.url, description, '5'),
    //   'useCases',
    // );

    // // === Relations ===
    // const insertRelations = async (table, key, ids) =>
    //   Promise.all(
    //     ids.map((id) => knex(table).insert({ deal_id: dealId, [key]: id })),
    //   );
    // await insertRelations('tagsDeals', 'tag_id', tagIds);
    // await insertRelations('highlightsDeals', 'highlight_id', highlightsIds);
    // await insertRelations('useCasesDeals', 'useCase_id', useCasesIds);

    return {
      successful: true,
      dealId,
      dealTitle: body.title,
    };
  } catch (error) {
    return error.message;
  }
};

module.exports = {
  getDealsBy,
  getDealById,
  getDealsAll,
  createDeal,
  createDealNode,
};
