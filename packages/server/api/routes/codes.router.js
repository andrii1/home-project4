/* TODO: This is just an example file to illustrate API routing and
documentation. Can be deleted when the first real route is added. */

const express = require('express');

const router = express.Router({ mergeParams: true });

// controllers
const codesController = require('../controllers/codes.controller');

router.get('/', (req, res, next) => {
  if (
    req.query.categories ||
    req.query.topics ||
    req.query.apps ||
    req.query.deals ||
    req.query.pricing ||
    req.query.other ||
    req.query.keywords ||
    req.query.search ||
    req.query.page
  ) {
    // const array = req.query.filteredTopics.split(',');
    codesController
      .getCodesBy({
        page: req.query.page,
        column: req.query.column,
        direction: req.query.direction,
        categories: req.query.categories,
        pricing: req.query.pricing,
        topics: req.query.topics,
        apps: req.query.apps,
        deals: req.query.deals,
        keywords: req.query.keywords,
        other: req.query.other,
        search: req.query.search,
      })
      .then((result) => res.json(result))
      .catch(next);
  } else if (req.query.deal) {
    codesController
      .getCodesByDeal(req.query.deal)
      .then((result) => res.json(result))
      .catch(next);
  } else {
    codesController
      .getCodesAll()
      .then((result) => res.json(result))
      .catch(next);
  }
});

/* Create Code */

router.post('/', (req, res, next) => {
  const { token } = req.headers;
  codesController
    .createCode(token, req.body)
    .then((result) => res.json(result))
    .catch(next);
});

router.post('/node', (req, res) => {
  const { token } = req.headers;
  codesController
    .createCodeNode(token, req.body)
    .then((result) => res.json(result))
    .catch((error) => {
      // eslint-disable-next-line no-console
      console.log(error);
      res.status(400).send('Bad request').end();
    });
});

router.get('/:id', (req, res, next) => {
  codesController
    .getCodeById(req.params.id)
    .then((result) => res.json(result))
    .catch(next);
});

module.exports = router;
