module.exports.up = async (knex) => {
  await knex.schema.alterTable('core', (table) => {
    table.boolean('hide_local_login').notNullable().defaultTo(false);
  });
};

module.exports.down = async (knex) => {
  await knex.schema.alterTable('core', (table) => {
    table.dropColumn('hide_local_login');
  });
};
