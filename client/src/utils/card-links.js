export const getLinkedCardIds = (links) => {
  const linkedCardIds = {};

  links.forEach(({ cardIds: [firstId, secondId] }) => {
    linkedCardIds[firstId] = [...(linkedCardIds[firstId] || []), secondId];
    linkedCardIds[secondId] = [...(linkedCardIds[secondId] || []), firstId];
  });

  return linkedCardIds;
};

export const getCardById = (boards) =>
  Object.fromEntries(boards.flatMap((board) => board.lists.flatMap((list) => list.cards.map((card) => [card.id, { ...card, listName: list.name, boardName: board.name, color: board.color }]))));

// Groups of cards linked to each other directly or through other cards, the most linked card of a group is the first one
export const getCardGroups = (cardById, linkedCardIds) => {
  const visitedIds = new Set();
  const groups = [];

  Object.keys(linkedCardIds).forEach((startId) => {
    if (visitedIds.has(startId)) {
      return;
    }

    const groupIds = [startId];
    visitedIds.add(startId);

    for (let i = 0; i < groupIds.length; i += 1) {
      linkedCardIds[groupIds[i]].forEach((id) => {
        if (!visitedIds.has(id)) {
          visitedIds.add(id);
          groupIds.push(id);
        }
      });
    }

    const cards = groupIds
      .sort((a, b) => linkedCardIds[b].length - linkedCardIds[a].length)
      .map((id) => ({
        ...cardById[id],
        linkedCards: linkedCardIds[id].map((linkedCardId) => cardById[linkedCardId]),
      }));

    groups.push({ id: cards[0].id, name: cards[0].name, cards });
  });

  return groups.sort((a, b) => b.cards.length - a.cards.length);
};

export const getMostLinkedBoardId = (boardId, cardById, links) => {
  const linkCounts = {};

  links.forEach(({ cardIds }) => {
    const [firstBoardId, secondBoardId] = cardIds.map((id) => cardById[id].boardId);

    if (firstBoardId !== secondBoardId && (firstBoardId === boardId || secondBoardId === boardId)) {
      const linkedBoardId = firstBoardId === boardId ? secondBoardId : firstBoardId;
      linkCounts[linkedBoardId] = (linkCounts[linkedBoardId] || 0) + 1;
    }
  });

  return Object.keys(linkCounts).sort((a, b) => linkCounts[b] - linkCounts[a])[0];
};
