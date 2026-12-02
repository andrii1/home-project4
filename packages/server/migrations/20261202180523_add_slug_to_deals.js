exports.up = function (knex) {
  return knex.schema.table('deals', (table) => {
    table.string('slug').nullable().unique();
  });
};

exports.down = function (knex) {
  return knex.schema.table('deals', (table) => {
    table.dropUnique(['slug']);
    table.dropColumn('slug');
  });
};
