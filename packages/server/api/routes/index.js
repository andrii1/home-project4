const express = require('express');

const router = express.Router();

const exampleResources = require('./exampleResources.router');
const apps = require('./apps.router');
const deals = require('./deals.router');
const categories = require('./categories.router');
const topics = require('./topics.router');
const users = require('./users.router');
const favorites = require('./favorites.router');
const ratings = require('./ratings.router');
const stripe = require('./stripe.router');
const comments = require('./comments.router');
const cloudinary = require('./cloudinary.router');
const appsAppStore = require('./appsAppStore.router');
const searches = require('./searches.router');
const codes = require('./codes.router');
const keywordsDeals = require('./keywordsDeals.router');
const keywordsCodes = require('./keywordsCodes.router');
const analytics = require('./analytics.router');
const positiveLikes = require('./positiveLikes.router');
const negativeLikes = require('./negativeLikes.router');
const threads = require('./threads.router');
const replies = require('./replies.router');
const ratingsForThreads = require('./ratingsForThreads.router');
const queries = require('./queries.router');
const blogs = require('./blogs.router');
const sitemaps = require('./sitemaps.router');

/* GET home page. */
// router.get('/', function(req, res, next) {
//   res.render('index', { title: 'Express' });
// });

const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerOptions = {
  swaggerDefinition: {
    info: {
      version: '1.0',
      title: 'Final project',
      description: 'API documentation for the final project',
      contact: {},
    },
    host: '',
    basePath: '/api',
  },
  securityDefinitions: {},
  apis: ['./api/routes/*.js'],
};

const swaggerDocument = swaggerJsDoc(swaggerOptions);

// Route for Swagger API Documentation
router.use('/documentation', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

router.use('/exampleResources', exampleResources);
router.use('/apps', apps);
router.use('/deals', deals);
router.use('/categories', categories);
router.use('/topics', topics);
router.use('/users', users);
router.use('/favorites', favorites);
router.use('/ratings', ratings);
router.use('/stripe', stripe);
router.use('/cloudinary', cloudinary);
router.use('/comments', comments);
router.use('/appsAppStore', appsAppStore);
router.use('/searches', searches);
router.use('/codes', codes);
router.use('/keywordsDeals', keywordsDeals);
router.use('/keywordsCodes', keywordsCodes);
router.use('/analytics', analytics);
router.use('/positiveLikes', positiveLikes);
router.use('/negativeLikes', negativeLikes);
router.use('/threads', threads);
router.use('/replies', replies);
router.use('/ratingsForThreads', ratingsForThreads);
router.use('/queries', queries);
router.use('/blogs', blogs);
router.use('/sitemaps', sitemaps);

module.exports = router;
