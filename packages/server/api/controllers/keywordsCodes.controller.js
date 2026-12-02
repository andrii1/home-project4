/* TODO: This is an example controller to illustrate a server side controller.
Can be deleted as soon as the first real controller is added. */

const knex = require('../../config/db');

/* Get all topics */
const getKeywords = async () => {
  try {
    const keywords = await knex('keywordsCodes');

    return keywords;
  } catch (error) {
    return error.message;
  }
};

// Get keywords by code
const getKeywordsByCode = async (code) => {
  try {
    const topics = await knex('keywordsCodes')
      .select('keywordsCodes.*')
      .join(
        'keywordsCodesCodes',
        'keywordsCodesCodes.keyword_id',
        '=',
        'keywordsCodes.id',
      )
      .where({ code_id: code });
    return topics;
  } catch (error) {
    return error.message;
  }
};

module.exports = {
  getKeywords,
  getKeywordsByCode,
};
