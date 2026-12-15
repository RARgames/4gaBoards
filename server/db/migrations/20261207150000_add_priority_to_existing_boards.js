module.exports.up = async (knex) => {
  await knex.raw(`
    INSERT INTO custom_field (board_id, name, description, type, preset, created_by_id, created_at)
    SELECT id, 'Priority', 'Indicates the importance of this card.', 'single_select', 'priority', created_by_id, CURRENT_TIMESTAMP
    FROM board
    ON CONFLICT (board_id, preset) DO NOTHING
  `);
};

module.exports.down = async (knex) => {
  await knex.transaction(async (transaction) => {
    const priorityIds = transaction('custom_field').select('id').where({ preset: 'priority' });

    await transaction('card_custom_field').whereIn('custom_field_id', priorityIds).delete();
    await transaction('custom_field').where({ preset: 'priority' }).delete();
  });
};
