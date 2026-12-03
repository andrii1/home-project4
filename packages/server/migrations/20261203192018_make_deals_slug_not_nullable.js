exports.up = function (knex) {
  return knex.schema.alterTable('deals', (table) => {
    table.string('slug').notNullable().alter();
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable('deals', (table) => {
    table.string('slug').nullable().alter();
  });
};
