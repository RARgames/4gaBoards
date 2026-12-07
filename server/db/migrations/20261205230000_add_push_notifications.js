module.exports.up = async (knex) => {
  await knex.schema.alterTable('core', (table) => {
    table.text('push_notifications_public_key').nullable();
    table.text('push_notifications_private_key').nullable();
  });

  await knex.schema.createTable('push_subscription', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('user_id').notNullable();
    table.text('endpoint').notNullable().unique();
    table.text('p256dh').notNullable();
    table.text('auth').notNullable();
    table.text('user_agent').nullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    table.index('user_id');
  });
};

module.exports.down = async (knex) => {
  await knex.schema.dropTable('push_subscription');
  await knex.schema.alterTable('core', (table) => {
    table.dropColumn('push_notifications_public_key');
    table.dropColumn('push_notifications_private_key');
  });
};
