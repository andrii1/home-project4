/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function (knex) {
  return knex.schema
    .createTable('keywordsCodes', (table) => {
      table.increments();
      table.string('slug').notNullable().unique();
      table.string('title').notNullable();
    })
    .createTable('keywordsCodesCodes', (table) => {
      table.increments();
      table.integer('code_id').unsigned();
      table
        .foreign('code_id')
        .references('id')
        .inTable('codes')
        .onDelete('CASCADE');
      table.integer('keyword_code_id').unsigned();
      table
        .foreign('keyword_code_id')
        .references('id')
        .inTable('keywordsCodes')
        .onDelete('CASCADE');

      table.unique(['code_id', 'keyword_code_id']);
    });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function (knex) {
  return knex.schema.dropTable('keywordsCodesCodes').dropTable('keywordsCodes');
};
