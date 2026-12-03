exports.up = function (knex) {
  return knex.schema.alterTable('categories', (table) => {
    table.string('slug').notNullable().alter();
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable('categories', (table) => {
    table.string('slug').nullable().alter();
  });
};
