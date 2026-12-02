/* TODO: This is just an example file to illustrate API routing and
documentation. Can be deleted when the first real route is added. */

const express = require('express');

const router = express.Router({ mergeParams: true });

// controllers
const keywordsCodesController = require('../controllers/keywordsCodes.controller');

router.get('/', (req, res, next) => {
  if (req.query.code) {
    keywordsCodesController
      .getKeywordsByCode(req.query.code)
      .then((result) => res.json(result))
      .catch(next);
  } else {
    try {
      keywordsCodesController
        .getKeywords()
        .then((result) => res.json(result))
        .catch(next);
    } catch (error) {
      res.status(404).json({ error: 'Bad Get Request' });
    }
  }
});

module.exports = router;
