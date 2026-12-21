const cardTypes = [
  { name: 'Basic Rock', type: 'rock', damage: 20, shieldGain: 0, shieldDamage: 0 },
  { name: 'Basic Paper', type: 'paper', damage: 0, shieldGain: 10, shieldDamage: 0 },
  { name: 'Basic Scissors', type: 'scissors', damage: 10, shieldGain: 0, shieldDamage: 25 }
];

const modifiersByType = {
  rock: [
    { id: 'rock-damage', value: 25, text: '+25 damage' },
    { id: 'rock-all', value: 15, text: '+15 damage to all enemies' },
    { id: 'rock-unshielded', value: 30, text: '+30 damage to enemies with no shield' },
    { id: 'rock-attack', value: 10, text: '+10 attack this turn, applied before damage' },
    { id: 'rock-draw', value: 1, text: 'Draw another Rock card' }
  ],
  paper: [
    { id: 'paper-heal', value: 10, text: 'Heal 10 HP' },
    { id: 'paper-shield-over-time', value: 10, turns: 3, text: 'Gain 10 shield per turn for 3 turns' },
    { id: 'paper-shield', value: 20, text: 'Gain 20 extra shield' },
    { id: 'paper-persistent-shield', value: 1, text: 'Shield persists for the rest of this floor' },
    { id: 'paper-shield-damage', value: 1, text: 'Deal damage equal to half your current shield' }
  ],
  scissors: [
    { id: 'scissors-pierce', value: 20, text: 'Deal 20 shield-piercing damage' },
    { id: 'scissors-weaken-shield', value: 10, text: 'The next enemy shield applied this turn is reduced by 10' },
    { id: 'scissors-shield-decay', value: 5, text: 'Target loses 5 shield each turn until its shield is gone' },
    { id: 'scissors-weaken-attack', value: 10, shieldedBonus: 20, text: 'Target’s next attack deals 10 less damage, or 30 less if it has shield' },
    { id: 'scissors-shield-break', value: 30, text: 'Deal 30 extra damage if this card breaks the target’s shield' }
  ]
};
const modifierOfferSize = 3;
const copiesPerCard = 3;
const handSizeLimit = 5;
const enemyAttackDamage = 8;
const enemyShieldGain = 15;
const enemyHealAmount = 15;
const enemyActionDelayMin = 1;
const enemyActionDelayMax = 4;
const discardActionDelay = 1;
const enemyResponseDelay = 450;
const enemyFadeDuration = 1200;
const bossHealDelay = 1000;
const bossHealAnimationDuration = 1200;
const goldPerEnemy = 70;
const goldTierBoost = 1.05;
const maxHealth = 100;
const healthPotionHealing = 20;
const buffPotionDamage = 10;
const buffPotionTurns = 3;
const defensePotionShield = 25;
const shopFloors = new Set([3, 9]);
const restFloors = new Set([6, 10]);
const bossFloor = 11;
const restHealing = 40;
const shopItems = [
  { id: 'health', name: 'Green Health Potion', cost: 25, description: `Heal ${healthPotionHealing} HP`, color: '#78c993' },
  { id: 'buff', name: 'Red Buff Potion', cost: 35, description: `+${buffPotionDamage} damage for ${buffPotionTurns} turns`, color: '#ec8883' },
  { id: 'defense', name: 'Blue Defense Potion', cost: 30, description: `Gain ${defensePotionShield} shield`, color: '#96c9ef' },
  { id: 'upgrade', name: 'Card Upgrader', cost: 50, description: 'Add a type-specific modifier to one card', color: '#f4bd69' },
  { id: 'smoke', name: 'Smoke Bomb', cost: 40, description: 'Skip one combat floor', color: '#d3c6e0' }
];
const enemyActions = {
  attack: { icon: '🗡️', label: 'Attack', value: enemyAttackDamage },
  shield: { icon: '🛡️', label: 'Defend', value: enemyShieldGain },
  heal: { icon: '🩹', label: 'Heal', value: enemyHealAmount },
  discard: { icon: '', label: 'Discard 1 Random Card', value: -1 },
  empower: { icon: '⚡', label: 'Empower next attack' },
  summon: { icon: '✦', label: 'Summon' },
  guardBoss: { icon: '🛡️', label: 'Shield the boss' },
  guardCooldown: { icon: '', label: 'On Cooldown' }
};
const enemyActionOptions = ['attack', 'shield', 'heal', 'discard'];
const enemyCounts = { 1: 1, 2: 1, 4: 1, 5: 2, 7: 3, 8: 2, 11: 1 };
const baseEnemy = {
  maxHealth,
  attack: enemyAttackDamage,
  shieldGain: enemyShieldGain,
  heal: enemyHealAmount
};
const strongerEnemy = {
  maxHealth: Math.round(baseEnemy.maxHealth * 1.25),
  attack: Math.round(baseEnemy.attack * 1.10),
  shieldGain: Math.round(baseEnemy.shieldGain * 1.05),
  heal: Math.round(baseEnemy.heal * 1.05)
};
const advancedEnemy = {
  maxHealth: Math.round(strongerEnemy.maxHealth * 1.10),
  attack: Math.round(strongerEnemy.attack * 1.10),
  shieldGain: Math.round(strongerEnemy.shieldGain * 1.10),
  heal: Math.round(strongerEnemy.heal * 1.10)
};
const bossStats = {
  maxHealth: 250,
  attack: 20,
  shieldGain: 50,
  healThreshold: 50,
  empoweredDamage: 30,
  empowerCooldown: 3,
  summonCount: 2
};
const bossGuardStats = { maxHealth: 25, shieldGain: 50 };
const startingState = {
  playerHealth: maxHealth,
  playerShield: 0,
  shieldPersists: false,
  enemyShieldPenalty: 0,
  attackBonus: 0,
  turn: 1
};

const state = {};
const run = {
  floor: 1,
  gold: 0,
  floorEntryHealth: maxHealth,
  deck: cardTypes.flatMap(card => Array.from({ length: copiesPerCard }, () => ({ ...card, modifiers: [] }))),
  inventory: { health: 1, buff: 1, defense: 1, upgrade: 1, smoke: 1 },
  buffTurns: 0
};
let shopStock = [];
const soldItems = new Set();
let stockedFloor;
let enemyResponseTimer;
const floorCount = document.querySelectorAll('.tower-floor').length;
const castleScene = document.querySelector('.castle-interior');
const battlefield = document.querySelector('.battlefield');
const enemyLine = document.querySelector('.enemy-line');
const enemyTemplate = document.querySelector('#enemy-template');
const goldAmount = document.querySelector('#gold-amount');
const floorNumber = document.querySelector('#floor-number');
const nextFloorButton = document.querySelector('#next-floor');
const playerHpBar = document.querySelector('#player-hp');
const playerShieldBadge = document.querySelector('#player-shield');
const combatStatus = document.querySelector('#combat-status');
const hand = document.querySelector('.hand');
const resetButton = document.querySelector('#reset-combat');
const testSuppliesButton = document.querySelector('#test-supplies');
const endTurnButton = document.querySelector('#end-turn');
const cancelTargetingButton = document.querySelector('#cancel-targeting');
const inventory = document.querySelector('.inventory');
const shop = document.querySelector('.shop');
const shopItemList = document.querySelector('.shop-items');
const shopStatus = document.querySelector('#shop-status');
const upgradePicker = document.querySelector('#upgrade-picker');
const upgradeDeck = document.querySelector('#upgrade-deck');
const modifierOptions = document.querySelector('#modifier-options');
const cancelUpgrade = document.querySelector('#cancel-upgrade');
const upgradeStatus = document.querySelector('#upgrade-status');
const modifierOffers = new Map();
const floorScene = document.querySelector('#floor-scene');
const shopWagon = document.querySelector('#shop-wagon');
const closeShop = document.querySelector('#close-shop');
const floorDoorway = document.querySelector('#floor-doorway');
const restButton = document.querySelector('#rest');
const focusButton = document.querySelector('#focus');
let upgradingFromFocus = false;

function livingEnemies() {
  return state.enemies.filter(enemy => enemy.health > 0);
}

function attackDamage(enemy) {
  const damage = enemy.attack + (enemy.empowered ? enemy.empoweredDamage : 0);
  const guardedBoss = enemy.kind === 'boss' && livingEnemies().some(fighter => fighter.kind === 'guard');
  const scaledDamage = guardedBoss ? Math.round(damage / 2) : damage;
  const penalty = enemy.attackPenalty + (enemy.shield > 0 ? enemy.shieldedAttackPenalty : 0);
  return Math.max(0, scaledDamage - penalty);
}

function createEnemies() {
  const count = enemyCounts[run.floor];
  enemyLine.dataset.count = run.floor === bossFloor ? bossStats.summonCount + 1 : count;
  const stats = { 4: strongerEnemy, 5: strongerEnemy, 8: advancedEnemy }[run.floor] ?? baseEnemy;
  const enemies = Array.from({ length: count }, (_, index) => {
    if (run.floor === bossFloor) {
      return createEnemy('Boss', bossStats, 'boss');
    }
    return createEnemy(count === 1 ? 'Enemy' : `Enemy ${index + 1}`, stats);
  });
  enemyLine.replaceChildren(...enemies.map(enemy => enemy.view));
  return enemies;
}

function createEnemy(name, stats, kind = 'normal') {
  const view = enemyTemplate.content.firstElementChild.cloneNode(true);
  const model = view.querySelector('.fighter-model');
  model.setAttribute('aria-label', `Attack ${name.toLowerCase()}`);
  view.dataset.kind = kind;
  const enemy = {
    ...stats, health: stats.maxHealth, shield: 0, name, kind, view, model,
    actionCount: 0, lastEmpower: -Infinity, empowered: false, healed: false,
    summoned: false, acted: false, shieldDecay: 0, attackPenalty: 0, shieldedAttackPenalty: 0,
    actionDelay: enemyActionDelayMin + Math.floor(Math.random() * (enemyActionDelayMax - enemyActionDelayMin + 1))
  };
  model.addEventListener('click', () => {
    const pending = state.pendingCard;
    if (pending && enemy.health > 0) playTurn(pending.index, pending.restoreFocus, enemy);
  });
  prepareEnemyTurn(enemy);
  return enemy;
}

function shuffle(pile) {
  for (let index = pile.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [pile[index], pile[swapIndex]] = [pile[swapIndex], pile[index]];
  }
  return pile;
}

function refillHand() {
  state.drawPile = shuffle([...state.drawPile, ...state.discard]);
  state.discard = [];
  while (state.hand.length < handSizeLimit && state.drawPile.length > 0) {
    state.hand.push(state.drawPile.pop());
  }
}

function openShop() {
  if (stockedFloor !== run.floor) {
    stockedFloor = run.floor;
    shopStock = shuffle([...shopItems]);
    soldItems.clear();
  }
  document.querySelector('#shop-heading').textContent = `Floor ${run.floor} Shop`;
  floorScene.hidden = true;
  shop.hidden = false;
  shopStatus.textContent = 'Spend gold on items or upgrade a card in your deck.';
  renderShop();
  renderInventory();
  closeShop.focus();
}

function restPlayer() {
  if (floorScene.hidden || !restFloors.has(run.floor) || state.playerHealth >= maxHealth) return;
  const recovered = Math.min(restHealing, maxHealth - state.playerHealth);
  state.playerHealth += recovered;
  moveToNextFloor();
}

function hasUnupgradedCards() {
  return run.deck.some(card => card.modifiers.length === 0);
}

function focusAtRestFloor() {
  if (floorScene.hidden || !restFloors.has(run.floor) || !hasUnupgradedCards()) return;
  openUpgradePicker(true);
}

function openUpgradePicker(fromFocus) {
  upgradingFromFocus = fromFocus;
  modifierOffers.clear();
  showUpgradeDeck();
  upgradePicker.showModal();
}

function renderDeckCards(container, selectCard) {
  container.replaceChildren(...run.deck.flatMap((card, index) => {
    if (card.modifiers.length > 0) return [];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'deck-card';
    const copyNumber = run.deck.slice(0, index + 1).filter(entry => entry.type === card.type).length;
    button.setAttribute('aria-label', `${card.name}, copy ${copyNumber}, ${cardDescription(card, baseCardDamage(card))}`);
    renderCardFace(button, card, baseCardDamage(card));
    button.addEventListener('click', () => selectCard(index));
    return [button];
  }));
}

function showUpgradeDeck() {
  upgradeDeck.hidden = false;
  modifierOptions.hidden = true;
  cancelUpgrade.hidden = false;
  upgradeStatus.textContent = 'Choose a card that has not been upgraded.';
  renderDeckCards(upgradeDeck, showModifierOptions);
}

function showModifierOptions(deckIndex) {
  const card = run.deck[deckIndex];
  if (!card || card.modifiers.length > 0) return;
  const available = modifiersByType[card.type];
  if (!available) {
    upgradeStatus.textContent = `No modifiers are available for ${card.type} cards yet. Choose another card.`;
    return;
  }
  if (!modifierOffers.has(deckIndex)) {
    modifierOffers.set(deckIndex, shuffle([...available]).slice(0, modifierOfferSize));
  }
  modifierOptions.replaceChildren(...modifierOffers.get(deckIndex).map(modifier => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = modifier.text;
    button.addEventListener('click', () => applyModifier(deckIndex, modifier));
    return button;
  }));
  upgradeDeck.hidden = true;
  modifierOptions.hidden = false;
  cancelUpgrade.hidden = true;
  upgradeStatus.textContent = `Choose a modifier for ${card.name}.`;
  modifierOptions.firstElementChild.focus();
}

function applyModifier(deckIndex, modifier) {
  const card = run.deck[deckIndex];
  if (!card || card.modifiers.length > 0 || (!upgradingFromFocus && !canUseItem('upgrade'))) return;
  if (!upgradingFromFocus) run.inventory.upgrade--;
  card.name = card.name.replace(/^Basic /, '');
  card.modifiers = [...card.modifiers, modifier];
  upgradePicker.close();
  const message = `${card.name}: ${modifier.text}.`;
  if (upgradingFromFocus) {
    moveToNextFloor();
  } else if (shopFloors.has(run.floor)) {
    shopStatus.textContent = message;
    renderInventory();
  } else {
    const copy = [...state.hand, ...state.drawPile, ...state.discard].find(item => item.deckIndex === deckIndex);
    if (copy) {
      copy.name = card.name;
      copy.modifiers = card.modifiers;
    }
    renderEncounter(message);
  }
}

function renderShop() {
  const buttons = shopStock.map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    const sold = soldItems.has(item.id);
    button.disabled = sold || run.gold < item.cost;
    const icon = createItemIcon(item);
    const price = document.createElement('span');
    price.className = 'shop-price';
    if (sold) {
      price.textContent = 'Sold';
    } else {
      const coin = document.createElement('span');
      coin.className = 'gold-coin';
      coin.setAttribute('aria-hidden', 'true');
      price.append(coin, String(item.cost));
      price.setAttribute('aria-label', `${item.cost} gold`);
    }
    button.append(icon, price);
    button.addEventListener('click', () => buyItem(item));
    const cost = sold ? 'Sold' : `${item.cost} gold`;
    return itemWithTooltip(button, item, item.description, `${item.name}. ${item.description}. ${cost}.`);
  });
  shopItemList.replaceChildren(...buttons);
}

function buyItem(item) {
  if (!shopFloors.has(run.floor) || soldItems.has(item.id) || run.gold < item.cost) return;
  run.inventory[item.id]++;
  run.gold -= item.cost;
  soldItems.add(item.id);
  goldAmount.textContent = run.gold;
  shopStatus.textContent = `Purchased ${item.name}.`;
  renderShop();
  renderInventory();
}

function canUseItem(id) {
  if (run.inventory[id] <= 0 || (id === 'smoke' && run.floor === bossFloor)) return false;
  if (id === 'upgrade' && !hasUnupgradedCards()) return false;
  if (id === 'upgrade' && shopFloors.has(run.floor) && (!shop.hidden || !floorScene.hidden)) return true;
  if (battlefield.hidden || hand.hidden || state.playerHealth === 0 || state.pendingCard ||
      enemyResponseTimer !== undefined || livingEnemies().length === 0) return false;
  if (id === 'health') return state.playerHealth < maxHealth;
  if (id === 'buff') return run.buffTurns === 0;
  return true;
}

function capitalizeWords(text) {
  return text.replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu,
    (match, separator, letter) => separator + letter.toUpperCase());
}

function itemWithTooltip(button, item, description, label) {
  const entry = document.createElement('div');
  entry.className = 'item-entry';
  const tooltip = document.createElement('span');
  tooltip.className = 'item-tooltip';
  tooltip.setAttribute('aria-hidden', 'true');
  const name = document.createElement('strong');
  name.textContent = item.name;
  const detail = document.createElement('span');
  detail.textContent = description;
  tooltip.append(name, detail);
  button.setAttribute('aria-label', label);
  if (button.disabled) {
    entry.tabIndex = 0;
    entry.setAttribute('aria-label', label);
  }
  entry.append(button, tooltip);
  return entry;
}

function createItemIcon(item) {
  const icon = document.createElement('span');
  icon.className = `item-icon item-icon-${item.id}`;
  icon.setAttribute('aria-hidden', 'true');
  icon.style.setProperty('--item-color', item.color);
  return icon;
}

function renderInventory() {
  const buttons = shopItems.filter(item => run.inventory[item.id] > 0).map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    const count = run.inventory[item.id];
    const detail = item.id === 'smoke' && run.floor === bossFloor
      ? 'Unavailable on boss floors' : item.description;
    button.disabled = !canUseItem(item.id);
    const icon = createItemIcon(item);
    const quantity = document.createElement('span');
    quantity.className = 'item-count';
    quantity.textContent = count;
    quantity.setAttribute('aria-hidden', 'true');
    button.append(icon, quantity);
    button.addEventListener('click', () => useItem(item.id));
    return itemWithTooltip(button, item, detail, `${item.name}, ${count}. ${detail}.`);
  });

  if (run.buffTurns > 0) {
    const indicator = document.createElement('span');
    indicator.className = 'buff-indicator';
    indicator.textContent = `Damage buff: ${run.buffTurns} turns left`;
    buttons.push(indicator);
  }
  inventory.replaceChildren(...buttons);
}

function useItem(id) {
  if (!canUseItem(id)) return;
  if (id === 'upgrade') {
    openUpgradePicker(false);
    return;
  }

  run.inventory[id]--;
  if (id === 'smoke') {
    battlefield.hidden = true;
    hand.hidden = true;
    resetButton.disabled = true;
    endTurnButton.hidden = true;
    renderInventory();
    showFloorExit(`Floor ${run.floor} skipped with a smoke bomb.`);
    return;
  }

  if (id === 'health') {
    state.playerHealth = Math.min(maxHealth, state.playerHealth + healthPotionHealing);
  } else if (id === 'buff') {
    run.buffTurns = buffPotionTurns;
  } else {
    state.playerShield += defensePotionShield;
  }

  renderEncounter(`Used ${shopItems.find(item => item.id === id).name}.`);
}

function grantTestSupplies() {
  if (testSuppliesButton.disabled) return;
  for (const item of shopItems) run.inventory[item.id]++;
  run.inventory.upgrade += 2;

  run.deck = cardTypes.map(card => ({ ...card, modifiers: [] }));

  const message = 'Added test items and reset your deck to three Basic cards.';
  if (!battlefield.hidden && !hand.hidden) {
    state.hand = [];
    state.discard = [];
    state.drawPile = run.deck.map((card, deckIndex) => ({ ...card, deckIndex }));
    refillHand();
    renderEncounter(message);
  } else {
    renderInventory();
    if (!shop.hidden) shopStatus.textContent = message;
  }
}

function startEncounter() {
  clearTimeout(enemyResponseTimer);
  enemyResponseTimer = undefined;
  testSuppliesButton.disabled = false;
  floorNumber.textContent = `Floor ${run.floor}`;
  nextFloorButton.hidden = true;
  const hasFight = Boolean(enemyCounts[run.floor]);
  castleScene.classList.toggle('boss-room', run.floor === bossFloor);
  battlefield.hidden = !hasFight;
  hand.hidden = !hasFight;
  resetButton.hidden = !hasFight;
  endTurnButton.hidden = !hasFight;
  cancelTargetingButton.hidden = true;
  shop.hidden = true;
  const hasShop = shopFloors.has(run.floor);
  const hasRest = restFloors.has(run.floor);
  floorScene.hidden = !hasShop && !hasRest;
  shopWagon.hidden = !hasShop;
  restButton.hidden = !hasRest;
  focusButton.hidden = !hasRest;
  if (!hasFight) {
    if (!floorScene.hidden) {
      combatStatus.classList.add('visually-hidden');
      restButton.setAttribute('aria-disabled', state.playerHealth >= maxHealth);
      focusButton.setAttribute('aria-disabled', !hasUnupgradedCards());
      floorDoorway.focus({ preventScroll: true });
    } else {
      showFloorExit(run.floor < floorCount ? 'No encounter on this floor.' : 'Tower complete.');
    }
    renderInventory();
    return;
  }

  Object.assign(state, startingState, {
    playerHealth: run.floorEntryHealth,
    drawPile: run.deck.map((card, deckIndex) => ({ ...card, deckIndex })),
    hand: [],
    discard: [],
    scheduledShield: [],
    pendingCard: null,
    enemies: createEnemies()
  });
  resetButton.disabled = false;
  refillHand();
  renderEncounter('Play cards or end your turn.');
}

function showFloorExit(message) {
  combatStatus.textContent = message;
  combatStatus.classList.remove('visually-hidden');
  if (run.floor < floorCount) {
    nextFloorButton.setAttribute('aria-label', `Next floor: Floor ${run.floor + 1}`);
    nextFloorButton.hidden = false;
    nextFloorButton.focus({ preventScroll: true });
  }
}

function completeFloor() {
  hand.hidden = true;
  renderInventory();
  resetButton.disabled = true;
  endTurnButton.hidden = true;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  setTimeout(() => {
    const reward = encounterGoldReward();
    run.gold += reward;
    goldAmount.textContent = run.gold;
    const completion = run.floor === bossFloor ? 'Tower complete.' : `Floor ${run.floor} complete.`;
    showFloorExit(reward > 0 ? `${completion} You earned ${reward} gold.` : completion);
  }, reducedMotion ? 0 : enemyFadeDuration);
}

function encounterGoldReward() {
  if (run.floor === bossFloor) return 0;
  const tier = run.floor >= 7 ? 2 : (run.floor >= 4 ? 1 : 0);
  const defeated = state.enemies.filter(enemy => enemy.health === 0).length;
  return Math.round(goldPerEnemy * goldTierBoost ** tier) * defeated;
}

async function moveToNextFloor() {
  testSuppliesButton.disabled = true;
  nextFloorButton.hidden = true;
  battlefield.hidden = true;
  shop.hidden = true;
  floorScene.hidden = true;
  renderInventory();
  combatStatus.classList.add('visually-hidden');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!reducedMotion) {
    const ascent = castleScene.animate([
      { transform: 'scale(1)', filter: 'brightness(1)' },
      { transform: 'translateX(-8%) scale(2.4)', filter: 'brightness(1)', offset: 0.45 },
      { transform: 'translate(-35%, 38%) scale(4)', filter: 'brightness(0)' }
    ], { duration: 1500, easing: 'ease-in-out' });
    await ascent.finished;
  }

  run.floor++;
  run.floorEntryHealth = state.playerHealth;
  startEncounter();
  if (!hand.hidden) {
    combatStatus.textContent = `Floor ${run.floor}. Choose a card to attack.`;
    hand.querySelector('.hand-card').focus({ preventScroll: true });
  }
}

function chooseEnemyAction(enemy) {
  if (enemy.kind === 'guard') {
    enemy.action = enemy.action === 'guardBoss' ? 'guardCooldown' : 'guardBoss';
    return;
  }

  if (enemy.kind === 'boss') {
    if (enemy.healed && !enemy.summoned) {
      enemy.action = 'summon';
    } else if (enemy.empowered) {
      enemy.action = 'attack';
    } else {
      const options = ['attack', 'shield'];
      if (enemy.actionCount - enemy.lastEmpower >= enemy.empowerCooldown) options.push('empower');
      enemy.action = options[Math.floor(Math.random() * options.length)];
    }
    return;
  }

  enemy.action = enemyActionOptions[Math.floor(Math.random() * enemyActionOptions.length)];
}

function prepareEnemyTurn(enemy) {
  chooseEnemyAction(enemy);
  enemy.acted = false;
  enemy.cardsUntilAction = enemy.action === 'discard' ? discardActionDelay : enemy.actionDelay;
}

function renderHealthBar(bar, health, capacity) {
  bar.querySelector('.health-fill').style.width = `${100 * health / capacity}%`;
  bar.querySelector('.health-value').textContent = `${health}/${capacity}`;
  bar.setAttribute('aria-valuemax', capacity);
  bar.setAttribute('aria-valuenow', health);
  const label = `${health} of ${capacity} HP`;
  bar.setAttribute('aria-valuetext', label);
  bar.title = capitalizeWords(label);
}

function renderShield(badge, shield) {
  badge.textContent = shield;
  badge.setAttribute('aria-label', `${shield} shield`);
}

function renderEncounter(message) {
  renderHealthBar(playerHpBar, state.playerHealth, maxHealth);
  renderShield(playerShieldBadge, state.playerShield);
  state.enemies.forEach(renderEnemy);
  const showStatus = state.pendingCard !== null || state.enemies.some(enemy => enemy.healPending) ||
    livingEnemies().length === 0 || state.playerHealth === 0;
  endTurnButton.disabled = enemyResponseTimer !== undefined || showStatus;
  testSuppliesButton.disabled = enemyResponseTimer !== undefined || state.pendingCard !== null;
  cancelTargetingButton.hidden = state.pendingCard === null;
  combatStatus.textContent = message;
  combatStatus.classList.toggle('visually-hidden', !showStatus);
  hand.replaceChildren(...state.hand.map((card, index) => {
    const slot = document.createElement('div');
    slot.className = 'hand-slot';
    slot.append(createCardButton(card, index));
    return slot;
  }));
  renderInventory();
}

function renderEnemy(enemy) {
  const hud = enemy.view.querySelector('.fighter-hud');
  hud.hidden = enemy.health === 0;
  enemy.view.classList.toggle('defeated', hud.hidden);
  enemy.model.disabled = hud.hidden || state.pendingCard === null;
  const bar = hud.querySelector('.health-bar');
  bar.setAttribute('aria-label', `${enemy.name} health`);
  renderHealthBar(bar, enemy.health, enemy.maxHealth);
  renderShield(hud.querySelector('.shield-badge'), enemy.shield);
  const enemyIntent = hud.querySelector('.enemy-intent');
  const action = enemyActions[enemy.action];
  const shieldValue = Math.max(0, (enemy.shieldGain ?? 0) - state.enemyShieldPenalty);
  const values = {
    shield: shieldValue,
    heal: enemy.kind === 'boss' ? enemy.maxHealth - enemy.health : enemy.heal,
    discard: action.value,
    empower: enemy.empoweredDamage,
    summon: enemy.summonCount,
    guardBoss: shieldValue
  };
  const amount = enemy.action === 'attack' ? attackDamage(enemy) : values[enemy.action];
  const value = enemy.action === 'empower' ? `+${amount}` : (amount ?? action.label);
  enemyIntent.hidden = state.playerHealth === 0;
  enemyIntent.querySelector('.intent-icon').textContent = action.icon;
  enemyIntent.querySelector('.intent-value').textContent = value;
  enemyIntent.querySelector('.intent-countdown').textContent = enemy.cardsUntilAction;
  enemyIntent.dataset.action = enemy.action;
  enemyIntent.title = capitalizeWords(action.label);
  const actionDescription = amount === undefined ? action.label : `${action.label}, ${value}`;
  const timing = enemy.acted ? 'already acted this turn' : `${enemy.cardsUntilAction} cards until action`;
  enemyIntent.setAttribute('aria-label', `${enemy.name}: ${actionDescription}, ${timing}`);
}

function modifierValue(card, id) {
  return card.modifiers.reduce((total, modifier) => total + (modifier.id === id ? modifier.value : 0), 0);
}

function baseCardDamage(card) {
  return card.damage + modifierValue(card, 'rock-damage');
}

function cardDamage(card) {
  const base = baseCardDamage(card);
  const attack = base > 0 ? base + state.attackBonus + (run.buffTurns > 0 ? buffPotionDamage : 0) : 0;
  const shieldDamage = Math.floor((state.playerShield + cardShieldGain(card)) / 2) *
    modifierValue(card, 'paper-shield-damage');
  return attack + shieldDamage;
}

function cardShieldGain(card) {
  return card.shieldGain + modifierValue(card, 'paper-shield');
}

function cardDescription(card, damage) {
  const description = damage > 0 ? [`${damage} damage`] : [];
  if (card.shieldGain > 0) description.push(`+${card.shieldGain} shield`);
  if (card.shieldDamage > 0) description.push(`+${card.shieldDamage} vs. shields`);
  if (card.targetsAll) description.push('Hits all enemies');
  description.push(...card.modifiers.filter(modifier => modifier.id !== 'rock-damage').map(modifier => modifier.text));
  return description.join(' · ');
}

function renderCardFace(button, card, damage) {
  const name = document.createElement('strong');
  name.textContent = card.name;
  const details = document.createElement('span');
  details.className = 'card-effect';
  details.textContent = cardDescription(card, damage);
  const type = document.createElement('span');
  type.className = 'card-type';
  type.textContent = `Type: ${card.type}`;
  button.append(name, details, type);
}

function createCardButton(card, index) {
  const button = document.createElement('button');
  button.className = 'hand-card';
  button.type = 'button';
  button.disabled = enemyResponseTimer !== undefined || state.pendingCard !== null ||
    livingEnemies().length === 0 || state.playerHealth === 0;
  renderCardFace(button, card, cardDamage(card));

  button.addEventListener('click', event => {
    if (event.pointerType === 'touch' && !button.hasAttribute('data-preview')) {
      hand.querySelector('[data-preview]')?.removeAttribute('data-preview');
      button.setAttribute('data-preview', '');
      return;
    }
    const restoreFocus = event.detail === 0;
    const [firstEnemy] = livingEnemies();
    if (livingEnemies().length > 1 && cardDamage(card) > 0 && !card.targetsAll) {
      state.pendingCard = { index, restoreFocus };
      renderEncounter(`Select an enemy to attack with ${card.name}.`);
      firstEnemy.model.focus({ preventScroll: true });
    } else {
      playTurn(index, restoreFocus, firstEnemy);
    }
  });
  return button;
}

function playCard(card, target) {
  state.attackBonus += modifierValue(card, 'rock-attack');
  const damage = cardDamage(card);
  const allEnemyDamage = modifierValue(card, 'rock-all');
  const unshieldedDamage = modifierValue(card, 'rock-unshielded');
  const shieldGain = cardShieldGain(card);
  const pierce = modifierValue(card, 'scissors-pierce');
  const shieldBreak = modifierValue(card, 'scissors-shield-break');
  const shieldDecay = modifierValue(card, 'scissors-shield-decay');
  const weakenAttack = card.modifiers.find(modifier => modifier.id === 'scissors-weaken-attack');
  state.enemyShieldPenalty += modifierValue(card, 'scissors-weaken-shield');
  state.playerShield += shieldGain;
  const enemies = card.targetsAll || allEnemyDamage > 0 ? livingEnemies() : [target];
  const results = [`Played ${card.name}.`];
  const restoredHealth = Math.min(maxHealth - state.playerHealth, modifierValue(card, 'paper-heal'));
  state.playerHealth += restoredHealth;
  if (restoredHealth > 0) results.push(`You healed ${restoredHealth} HP.`);
  for (const modifier of card.modifiers) {
    if (modifier.id === 'paper-shield-over-time') {
      state.scheduledShield.push({ amount: modifier.value, turnsRemaining: modifier.turns });
    }
  }
  if (modifierValue(card, 'paper-persistent-shield') > 0) state.shieldPersists = true;
  for (const enemy of enemies) {
    const primary = card.targetsAll || enemy === target;
    const bonus = primary && enemy.shield === 0 ? unshieldedDamage : 0;
    const total = allEnemyDamage + (primary ? damage + bonus : 0);
    const shieldDamage = primary ? card.shieldDamage : 0;
    if (total > 0 || shieldDamage > 0 || (primary && pierce > 0)) {
      results.push(damageEnemy(enemy, total, shieldDamage, primary ? pierce : 0, primary ? shieldBreak : 0));
    }
    if (primary && enemy.health > 0) {
      if (enemy.shield > 0) enemy.shieldDecay += shieldDecay;
      if (weakenAttack) {
        enemy.attackPenalty += weakenAttack.value;
        enemy.shieldedAttackPenalty += weakenAttack.shieldedBonus;
      }
    }
  }
  if (shieldGain > 0) results.push(`You gained ${shieldGain} shield.`);
  const rocksDrawn = drawRockCards(modifierValue(card, 'rock-draw'));
  if (rocksDrawn > 0) results.push(`Drew ${rocksDrawn} Rock card(s).`);
  return results.join(' ');
}

function drawRockCards(count) {
  let drawn = 0;
  while (drawn < count && state.hand.length < handSizeLimit) {
    const index = state.drawPile.findLastIndex(card => card.type === 'rock');
    if (index === -1) break;
    const [card] = state.drawPile.splice(index, 1);
    state.hand.push(card);
    drawn++;
  }
  return drawn;
}

function grantScheduledShield() {
  for (const effect of state.scheduledShield) {
    state.playerShield += effect.amount;
    effect.turnsRemaining--;
  }
  state.scheduledShield = state.scheduledShield.filter(effect => effect.turnsRemaining > 0);
}

function damageEnemy(enemy, damage, shieldDamage, piercingDamage = 0, shieldBreakDamage = 0) {
  const previousShield = enemy.shield;
  const bonusShieldDamage = Math.min(enemy.shield, shieldDamage);
  enemy.shield -= bonusShieldDamage;
  const blocked = Math.min(enemy.shield, damage);
  enemy.shield -= blocked;
  const shieldBroken = previousShield > 0 && enemy.shield === 0;
  if (shieldBroken) enemy.shieldDecay = 0;
  const previousHealth = enemy.health;
  const healthDamageTotal = damage - blocked + piercingDamage + (shieldBroken ? shieldBreakDamage : 0);
  enemy.health = Math.max(0, enemy.health - healthDamageTotal);
  if (enemy.kind === 'boss' && !enemy.healed && enemy.health <= enemy.healThreshold) {
    const healthDamage = previousHealth - enemy.healThreshold;
    enemy.health = enemy.healThreshold;
    enemy.healPending = true;
    enemy.action = 'heal';
    return `Boss took ${healthDamage} HP damage and is preparing to heal.`;
  }
  const healthDamage = previousHealth - enemy.health;

  return `${enemy.name} took ${healthDamage} HP damage and lost ${blocked + bonusShieldDamage} shield.`;
}

function grantEnemyShield(target, amount) {
  const gained = Math.max(0, amount - state.enemyShieldPenalty);
  state.enemyShieldPenalty = 0;
  target.shield += gained;
  return gained;
}

function takeEnemyAction(enemy) {
  enemy.actionCount++;
  if (enemy.action === 'attack') {
    const damage = attackDamage(enemy);
    enemy.empowered = false;
    enemy.attackPenalty = 0;
    enemy.shieldedAttackPenalty = 0;
    const blocked = Math.min(state.playerShield, damage);
    state.playerShield -= blocked;
    const healthDamage = Math.min(state.playerHealth, damage - blocked);
    state.playerHealth -= healthDamage;
    return `${enemy.name} attacked for ${damage}. You blocked ${blocked} and lost ${healthDamage} HP.`;
  }

  if (enemy.action === 'shield') {
    const shield = grantEnemyShield(enemy, enemy.shieldGain);
    return `${enemy.name} gained ${shield} shield.`;
  }

  if (enemy.action === 'heal') {
    const recovered = Math.min(enemy.heal, enemy.maxHealth - enemy.health);
    enemy.health += recovered;
    return `${enemy.name} healed ${recovered} HP.`;
  }

  if (enemy.action === 'empower') {
    enemy.lastEmpower = enemy.actionCount;
    enemy.empowered = true;
    return `Boss empowered its next attack with ${enemy.empoweredDamage} extra damage.`;
  }

  if (enemy.action === 'summon') {
    enemy.summoned = true;
    const guards = Array.from({ length: enemy.summonCount }, (_, index) =>
      createEnemy(`Guard ${index + 1}`, bossGuardStats, 'guard')
    );
    guards.forEach((guard, index) => {
      guard.view.dataset.side = index === 0 ? 'left' : 'right';
    });
    state.enemies.push(...guards);
    enemyLine.append(...guards.map(guard => guard.view));
    return `Boss summoned ${guards.length} guards.`;
  }

  if (enemy.action === 'guardBoss') {
    const boss = state.enemies.find(fighter => fighter.kind === 'boss');
    const shield = grantEnemyShield(boss, enemy.shieldGain);
    return `${enemy.name} gave the boss ${shield} shield.`;
  }

  if (enemy.action === 'guardCooldown') {
    return `${enemy.name}'s shield is on cooldown.`;
  }

  if (state.hand.length === 0) return 'Enemy tried to discard a card. Your hand was empty.';
  const index = Math.floor(Math.random() * state.hand.length);
  const [card] = state.hand.splice(index, 1);
  state.discard.push(card);
  return `${enemy.name} discarded your ${card.name}.`;
}

function focusHandOrEndTurn(index, restoreFocus) {
  if (!restoreFocus) return;
  const next = hand.children[Math.min(index, hand.children.length - 1)]?.firstElementChild;
  const fallback = endTurnButton.disabled ? resetButton : endTurnButton;
  (next && !next.disabled ? next : fallback).focus({ preventScroll: true });
}

function cancelTargeting() {
  const pending = state.pendingCard;
  if (!pending) return;
  state.pendingCard = null;
  renderEncounter('Targeting canceled. Choose a card or end your turn.');
  focusHandOrEndTurn(pending.index, true);
}

function playTurn(index, restoreFocus, target) {
  state.pendingCard = null;
  const [card] = state.hand.splice(index, 1);
  state.discard.push(card);
  const result = playCard(card, target);
  const healingBoss = state.enemies.find(enemy => enemy.healPending);
  if (healingBoss) {
    queueBossHeal(healingBoss, result, restoreFocus);
    return;
  }
  if (state.enemies.some(enemy => enemy.kind === 'boss' && enemy.health === 0)) {
    state.enemies.filter(enemy => enemy.kind === 'guard').forEach(guard => { guard.health = 0; });
  }
  if (livingEnemies().length === 0) {
    state.playerShield = 0;
    state.attackBonus = 0;
    run.buffTurns = Math.max(0, run.buffTurns - 1);
    renderEncounter(`${result} Encounter cleared.`);
    completeFloor();
    return;
  }

  const waiting = livingEnemies().filter(enemy => !enemy.acted);
  waiting.forEach(enemy => { enemy.cardsUntilAction--; });
  const enemyResults = resolveEnemyActions(waiting.filter(enemy => enemy.cardsUntilAction === 0));
  const outcome = state.playerHealth === 0 ? ' You were defeated.' : '';
  renderEncounter(`${result} ${enemyResults.join(' ')}${outcome}`);
  focusHandOrEndTurn(index, restoreFocus);
}

function resolveEnemyActions(enemies) {
  const results = [];
  for (const enemy of enemies) {
    if (state.playerHealth === 0) break;
    enemy.acted = true;
    enemy.cardsUntilAction = 0;
    results.push(takeEnemyAction(enemy));
  }
  return results;
}

function endPlayerTurn(event) {
  if (endTurnButton.disabled || endTurnButton.hidden) return;
  queueEnemyTurn(event.detail === 0);
}

function queueBossHeal(boss, message, restoreFocus) {
  state.discard.push(...state.hand);
  state.hand = [];
  enemyResponseTimer = setTimeout(() => {
    const fill = boss.view.querySelector('.health-fill');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function finishHeal() {
      fill.style.transition = '';
      boss.health = boss.maxHealth;
      boss.healed = true;
      boss.action = 'summon';
      queueEnemyTurn(restoreFocus, boss);
    }

    if (reducedMotion) {
      finishHeal();
      return;
    }

    combatStatus.textContent = 'Boss is healing.';
    fill.style.transition = `width ${bossHealAnimationDuration}ms ease-in-out`;
    fill.style.width = '100%';
    enemyResponseTimer = setTimeout(finishHeal, bossHealAnimationDuration);
  }, bossHealDelay);
  renderEncounter(`${message} Your remaining hand was discarded.`);
}

function queueEnemyTurn(restoreFocus, forcedBoss) {
  const survivors = livingEnemies();

  enemyResponseTimer = setTimeout(() => {
    enemyResponseTimer = undefined;
    if (forcedBoss) forcedBoss.healPending = false;
    const enemyResults = resolveEnemyActions(survivors.filter(enemy => !enemy.acted || enemy === forcedBoss));
    if (!state.shieldPersists) state.playerShield = 0;
    state.enemyShieldPenalty = 0;
    state.attackBonus = 0;
    run.buffTurns = Math.max(0, run.buffTurns - 1);
    if (state.playerHealth > 0) {
      state.turn++;
      grantScheduledShield();
      refillHand();
      for (const enemy of livingEnemies()) {
        enemy.shield = Math.max(0, enemy.shield - enemy.shieldDecay);
        if (enemy.shield === 0) enemy.shieldDecay = 0;
      }
      survivors.forEach(prepareEnemyTurn);
    }
    const outcome = state.playerHealth === 0 ? ' You were defeated.' : '';
    renderEncounter(`${enemyResults.join(' ')}${outcome}`);
    focusHandOrEndTurn(0, restoreFocus);
  }, enemyResponseDelay);
  renderEncounter(forcedBoss ? 'Boss healed. Enemy turn.' : 'Enemy turn.');
}

resetButton.addEventListener('click', startEncounter);
testSuppliesButton.addEventListener('click', grantTestSupplies);
endTurnButton.addEventListener('click', endPlayerTurn);
cancelTargetingButton.addEventListener('click', cancelTargeting);
nextFloorButton.addEventListener('click', moveToNextFloor);
restButton.addEventListener('click', () => restPlayer());
focusButton.addEventListener('click', focusAtRestFloor);
shopWagon.addEventListener('click', openShop);
floorDoorway.addEventListener('click', moveToNextFloor);
closeShop.addEventListener('click', () => {
  shop.hidden = true;
  floorScene.hidden = false;
  shopWagon.focus({ preventScroll: true });
});
cancelUpgrade.addEventListener('click', () => {
  if (modifierOptions.hidden) upgradePicker.close();
});
upgradePicker.addEventListener('cancel', event => {
  if (!modifierOptions.hidden) event.preventDefault();
});
