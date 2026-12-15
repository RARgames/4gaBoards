module.exports.up = (knex) =>
  knex.schema.createTable('custom_field', (table) => {
    /* Columns */

    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('board_id').notNullable();

    table.text('name').notNullable();
    table.text('description').notNullable();
    table.text('color');
    table.text('type').notNullable();
    table.text('preset');

    table.bigInteger('created_by_id').notNullable();
    table.bigInteger('updated_by_id');
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    /* Indexes */

    table.unique(['board_id', 'name']);
    table.unique(['board_id', 'preset']);
  });

module.exports.down = (knex) => knex.schema.dropTable('custom_field');
