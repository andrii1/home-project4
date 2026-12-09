exports.up = function (knex) {
  return knex.schema.table('apps', (table) => {
    table.string('slug');
  });
};

exports.down = function (knex) {
  return knex.schema.table('apps', (table) => {
    table.dropColumn('slug');
  });
};
