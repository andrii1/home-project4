/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function (knex) {
  return knex.schema
    .createTable('keywordsDeals', (table) => {
      table.increments();
      table.string('slug').notNullable().unique();
      table.string('title').notNullable();
    })
    .createTable('keywordsDealsDeals', (table) => {
      table.increments();
      table.integer('deal_id').unsigned();
      table
        .foreign('deal_id')
        .references('id')
        .inTable('deals')
        .onDelete('CASCADE');

      table.integer('keyword_deal_id').unsigned();
      table
        .foreign('keyword_deal_id')
        .references('id')
        .inTable('keywordsDeals')
        .onDelete('CASCADE');

      table.unique(['deal_id', 'keyword_deal_id']);
    });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function (knex) {
  return knex.schema.dropTable('keywordsDealsDeals').dropTable('keywordsDeals');
};
