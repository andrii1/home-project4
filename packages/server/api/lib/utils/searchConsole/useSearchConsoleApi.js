/* eslint-disable no-console */
const { google } = require('googleapis');
require('dotenv').config();

const searchconsole = google.searchconsole('v1');

console.log(
  'GOOGLE_CREDENTIALS_B64 is set:',
  !!process.env.GOOGLE_CREDENTIALS_B64,
);

// Decode base64 and parse JSON
const key = JSON.parse(
  Buffer.from(process.env.GOOGLE_CREDENTIALS_B64, 'base64').toString('utf8'),
);

function getDateRange(days = 28) {
  const end = new Date();
  const start = new Date();

  start.setDate(end.getDate() - days);

  const format = (d) => d.toISOString().split('T')[0];

  return {
    startDate: format(start),
    endDate: format(end),
  };
}

async function getSearchQueries(days = 28, pageType = 'codes') {
  const auth = new google.auth.GoogleAuth({
    credentials: key,
    scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
  });

  const authClient = await auth.getClient();

  const { startDate, endDate } = getDateRange(days);

  const isDeals = pageType === 'deals';

  const pageRegex = isDeals
    ? '^https://www\\.topappdeals\\.com/deals/[^/]+$'
    : '^https://www\\.topappdeals\\.com/codes/[0-9]+$';

  const res = await searchconsole.searchanalytics.query({
    auth: authClient,
    siteUrl: 'sc-domain:topappdeals.com',
    requestBody: {
      startDate,
      endDate,
      dimensions: ['query', 'page'],
      dimensionFilterGroups: [
        {
          groupType: 'and',
          filters: [
            {
              dimension: 'page',
              operator: 'includingRegex',
              expression: pageRegex,
            },
          ],
        },
      ],
      rowLimit: 25000,
    },
  });

  const rows = res.data.rows || [];

  const result = rows.map((row) => {
    const page = row.keys[1];
    const match = page.match(isDeals ? /\/deals\/([^/]+)$/ : /\/codes\/(\d+)$/);

    return {
      query: row.keys[0],
      page,
      [`${pageType.slice(0, -1)}_${isDeals ? 'slug' : 'id'}`]: isDeals
        ? match[1]
        : Number(match[1]),
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: row.ctr,
      position: row.position,
    };
  });

  console.log(
    `GSC: fetched ${result.length} ${pageType} query/page combinations (${startDate} - ${endDate})`,
  );
  console.log(result.slice(0, 5));

  return result;
}

// Example:
// getSearchQueries(7).then(console.log).catch(console.error);

// getSearchQueries(28, 'deals')
//   .then((rows) => console.log(rows.slice(0, 5)))
//   .catch(console.error);

module.exports = getSearchQueries;
