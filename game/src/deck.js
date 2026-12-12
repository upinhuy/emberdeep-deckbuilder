// The deck: draw pile, discard pile and exhaust pile. Cards move draw ->
// hand -> discard (or exhaust); when the draw pile runs out, the discard
// pile is shuffled back in. Nothing here knows about combat rules, only
// about where cards are.

import { shuffle } from './random.js';

export function createDeck(cardIds) {
  return {
    drawPile: cardIds.slice(),
    discardPile: [],
    exhaustPile: [],
  };
}

export function drawCount(deck) {
  return deck.drawPile.length;
}

export function discardCount(deck) {
  return deck.discardPile.length;
}

/** Draw up to `n` cards from the deck into `hand`, reshuffling discards. */
export function drawCards(deck, hand, n, random) {
  for (let i = 0; i < n; i += 1) {
    if (deck.drawPile.length === 0) {
      if (deck.discardPile.length === 0) return;
      deck.drawPile = shuffle(random, deck.discardPile);
      deck.discardPile = [];
    }
    hand.push(deck.drawPile.pop());
  }
}

/** Move a played card from the hand to the discard (or exhaust) pile. */
export function playCardToPile(deck, hand, index, exhaust) {
  const [cardId] = hand.splice(index, 1);
  if (exhaust) deck.exhaustPile.push(cardId);
  else deck.discardPile.push(cardId);
  return cardId;
}

/** Discard the whole hand at the end of a turn. */
export function discardHand(deck, hand) {
  while (hand.length > 0) deck.discardPile.push(hand.pop());
}

/** Rebuild the full deck list (draw + discard + exhaust + hand) for the map. */
export function fullDeckList(deck, hand) {
  return deck.drawPile.concat(deck.discardPile, deck.exhaustPile, hand);
}
