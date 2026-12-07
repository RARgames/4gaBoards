module.exports.up = (knex) =>
  knex.schema.createTable('card_custom_field', (table) => {
    /* Columns */

    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));

    table.bigInteger('card_id').notNullable();
    table.bigInteger('custom_field_id').notNullable();
    table.jsonb('value').notNullable();

    table.bigInteger('created_by_id').notNullable();
    table.bigInteger('updated_by_id');
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    /* Indexes */

    table.unique(['card_id', 'custom_field_id']);
    table.index('custom_field_id');
  });

module.exports.down = (knex) => knex.schema.dropTable('card_custom_field');
