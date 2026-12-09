module.exports.up = async (knex) => {
  await knex.schema.alterTable('push_subscription', (table) => {
    table.boolean('is_mobile').notNullable().defaultTo(false);
  });
};

module.exports.down = async (knex) => {
  await knex.schema.alterTable('push_subscription', (table) => {
    table.dropColumn('is_mobile');
  });
};
