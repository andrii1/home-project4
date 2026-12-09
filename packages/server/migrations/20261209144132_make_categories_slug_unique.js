exports.up = function (knex) {
  return knex.schema.alterTable('categories', (table) => {
    table.unique('slug');
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable('categories', (table) => {
    table.dropUnique(['slug']);
  });
};
