exports.up = function (knex) {
  return knex.schema.table('topics', (table) => {
    table.string('slug');
  });
};

exports.down = function (knex) {
  return knex.schema.table('topics', (table) => {
    table.dropColumn('slug');
  });
};
