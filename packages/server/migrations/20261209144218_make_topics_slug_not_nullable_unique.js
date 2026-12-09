exports.up = function (knex) {
  return knex.schema.alterTable('topics', (table) => {
    table.string('slug').notNullable().alter();
    table.unique('slug');
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable('topics', (table) => {
    table.dropUnique(['slug']);
    table.string('slug').nullable().alter();
  });
};
