/* TODO: This is just an example file to illustrate API routing and
documentation. Can be deleted when the first real route is added. */

const express = require('express');

const router = express.Router({ mergeParams: true });

// controllers
const dealsController = require('../controllers/deals.controller');

router.get('/', (req, res, next) => {
  if (
    req.query.categories ||
    req.query.pricing ||
    req.query.platforms ||
    req.query.socials ||
    req.query.other ||
    req.query.search ||
    req.query.tags ||
    req.query.highlights ||
    req.query.useCases ||
    req.query.industries ||
    req.query.page
  ) {
    // const array = req.query.filteredTopics.split(',');
    dealsController
      .getDealsBy({
        page: req.query.page,
        column: req.query.column,
        direction: req.query.direction,
        categories: req.query.categories,
        pricing: req.query.pricing,
        platforms: req.query.platforms,
        socials: req.query.socials,
        other: req.query.other,
        search: req.query.search,
        tags: req.query.tags,
        highlights: req.query.highlights,
        useCases: req.query.useCases,
        industries: req.query.industries,
      })
      .then((result) => res.json(result))
      .catch(next);
  } else {
    dealsController
      .getDealsAll()
      .then((result) => res.json(result))
      .catch(next);
  }
});

/* Create Deals */

router.post('/', (req, res, next) => {
  const { token } = req.headers;
  dealsController
    .createDeals(token, req.body)
    .then((result) => res.json(result))
    .catch(next);
});

router.get('/:id', (req, res, next) => {
  dealsController
    .getDealById(req.params.id)
    .then((result) => res.json(result))
    .catch(next);
});

router.patch('/:id', (req, res, next) => {
  const { token } = req.headers;
  dealsController
    .editDeal(token, req.params.id, req.body)
    .then((result) => res.json(result))
    .catch(next);
});

router.post('/node', (req, res) => {
  const { token } = req.headers;
  dealsController
    .createDealNode(token, req.body)
    .then((result) => res.json(result))
    .catch((error) => {
      // eslint-disable-next-line no-console
      console.log(error);
      res.status(400).send('Bad request').end();
    });
});

module.exports = router;
