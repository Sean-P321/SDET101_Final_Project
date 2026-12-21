const cardTypes = [
  { name: 'Basic Rock', type: 'rock', damage: 20, shieldGain: 0, shieldDamage: 0 },
  { name: 'Basic Paper', type: 'paper', damage: 0, shieldGain: 10, shieldDamage: 0 },
  { name: 'Basic Scissors', type: 'scissors', damage: 10, shieldGain: 0, shieldDamage: 25 }
];
const handTypeOrder = cardTypes.map(card => card.type);

const modifiersByType = {
  rock: [
    { id: 'rock-damage', value: 25, text: '+25 damage' },
    { id: 'rock-all', value: 15, text: '+15 damage to all enemies' },
    { id: 'rock-unshielded', value: 30, text: '+30 damage to enemies with no shield' },
    { id: 'rock-attack', value: 10, text: '+10 Rock damage this turn, applied before damage' },
    { id: 'rock-draw', value: 1, text: 'Draw another Rock card' }
  ],
  paper: [
    { id: 'paper-heal', value: 20, text: 'Heal 20 HP' },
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
const cardPreviewHoldDuration = 1000;
const cardPreviewMoveTolerance = 12;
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
const bossFloor = 30;
const floorsPerBlock = 5;
const minimumFightsPerBlock = 2;
const maximumFightStreak = 3;
const maximumShopStreak = 2;
const fallbackShopFloor = 12;
const fixedFloors = {
  1: { kind: 'fight', enemies: 1 },
  2: { kind: 'fight', enemies: 1 },
  20: { kind: 'fight', enemies: 3 },
  29: { kind: 'rest' },
  [bossFloor]: { kind: 'boss', enemies: 1 }
};
const restHealing = 40;
const shopItems = [
  { id: 'health', slot: 1, name: 'Green Health Potion', cost: 30, description: `Heal ${healthPotionHealing} HP`, color: '#78c993' },
  { id: 'buff', slot: 1, name: 'Red Buff Potion', cost: 30, description: `+${buffPotionDamage} damage for ${buffPotionTurns} turns`, color: '#ec8883' },
  { id: 'defense', slot: 1, name: 'Blue Defense Potion', cost: 30, description: `Gain ${defensePotionShield} shield`, color: '#96c9ef' },
  { id: 'upgrade', slot: 2, name: 'Card Upgrader', cost: 50, description: 'Add a type-specific modifier to one card', color: '#f4bd69' },
  { id: 'smoke', slot: 2, name: 'Smoke Bomb', cost: 50, description: 'Skip one combat floor', color: '#d3c6e0' },
  { id: 'boulder', slot: 3, name: 'Boulder', cost: 100, description: 'Instantly defeat one target enemy', color: '#9ba4b1' },
  { id: 'blank', slot: 3, name: 'Blank Card', cost: 100, description: 'Duplicate one card in your deck', color: '#e7ddca' },
  { id: 'rusty', slot: 3, name: 'Rusty Scissors', cost: 100, description: 'Destroy one card in your deck', color: '#c48d6e' }
];
const quillAndInk = { id: 'quill', name: 'Quill And Ink', description: 'Replace a card’s modifier with a different one', color: '#bcc4e6' };
const quillBaseCost = 50;
const quillCostIncrease = 25;
const armoryUpgrades = [
  { id: 'armor', name: 'Chestplate', bonus: 5, description: 'Passively block 5 damage from every attack', color: '#9ab1c8' },
  { id: 'fist', name: 'Bronze Fist', bonus: 5, description: 'Damage-dealing cards deal 5 extra damage', color: '#cb925c' },
  { id: 'cane', name: 'Old Cane', bonus: 5, description: 'Heal 5 HP at the start of every turn', color: '#a77c59' }
];
const armoryPrices = [200, 300, 500];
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
  rockDamageBonus: 0,
  turn: 1
};

const state = {};
const routeSeed = Math.floor(Math.random() * 0x100000000);
const saveKey = 'boulders-tower-save-v1';
const run = {
  seed: routeSeed,
  floor: 1,
  floorPlan: createFloorPlan(routeSeed),
  gold: 0,
  floorEntryHealth: maxHealth,
  deck: cardTypes.flatMap(card => Array.from({ length: copiesPerCard }, () => ({ ...card, modifiers: [] }))),
  inventory: { health: 1, buff: 1, defense: 1, upgrade: 1, smoke: 1, boulder: 0, blank: 0, rusty: 0 },
  armoryItems: [],
  buffTurns: 0
};
let shopStock = [];
let armoryOffer;
const soldItems = new Set();
let stockedFloor;
let activeVendor;
let quillUsesOnFloor = 0;
let enemyResponseTimer;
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
let dismissingCardPreview = false;
let handPanFrame;
let handPanDirection = 0;
let previousHandPanTime;
const skipFloorButton = document.querySelector('#skip-floor');
const pauseButton = document.querySelector('#pause-game');
const pauseMenu = document.querySelector('#pause-menu');
const saveStatus = document.querySelector('#save-status');
const towerMapButton = document.querySelector('#open-tower-map');
const towerMap = document.querySelector('#tower-map');
const towerMapFloors = document.querySelector('#tower-map-floors');
const endTurnButton = document.querySelector('#end-turn');
const cancelTargetingButton = document.querySelector('#cancel-targeting');
const inventory = document.querySelector('.inventory');
const armoryInventory = document.querySelector('.armory-inventory');
const shop = document.querySelector('.shop');
const shopItemList = document.querySelector('.shop-items');
const quillService = document.querySelector('#quill-service');
const shopStatus = document.querySelector('#shop-status');
const upgradePicker = document.querySelector('#upgrade-picker');
const upgradeDeck = document.querySelector('#upgrade-deck');
const modifierOptions = document.querySelector('#modifier-options');
const cancelUpgrade = document.querySelector('#cancel-upgrade');
const upgradeStatus = document.querySelector('#upgrade-status');
const modifierOffers = new Map();
const floorScene = document.querySelector('#floor-scene');
const shopWagon = document.querySelector('#shop-wagon');
const armoryWagon = document.querySelector('#armory-wagon');
const closeShop = document.querySelector('#close-shop');
const floorDoorway = document.querySelector('#floor-doorway');
const restButton = document.querySelector('#rest');
const focusButton = document.querySelector('#focus');
let deckPickerAction;
let floorChanging = false;

function livingEnemies() {
  return state.enemies.filter(enemy => enemy.health > 0);
}

function attackDamage(enemy) {
  const damage = enemy.attack + (enemy.empowered ? enemy.empoweredDamage : 0);
  const guardedBoss = enemy.kind === 'boss' && livingEnemies().some(fighter => fighter.kind === 'guard');
  const scaledDamage = guardedBoss ? Math.round(damage / 2) : damage;
  const penalty = enemy.attackPenalty + (enemy.shield > 0 ? enemy.shieldedAttackPenalty : 0);
  return Math.max(0, scaledDamage - penalty - armoryBonus('armor'));
}

function armoryBonus(id) {
  return run.armoryItems.find(item => item.id === id)?.bonus ?? 0;
}

function healFromCane() {
  state.playerHealth = Math.min(maxHealth, state.playerHealth + armoryBonus('cane'));
}

function createEnemies() {
  const count = run.floorPlan[run.floor].enemies;
  enemyLine.dataset.count = run.floor === bossFloor ? bossStats.summonCount + 1 : count;
  const stats = run.floor >= 8 ? advancedEnemy : (run.floor >= 4 ? strongerEnemy : baseEnemy);
  const enemies = Array.from({ length: count }, (_, index) => {
    if (run.floor === bossFloor) {
      return createEnemy('Boss', bossStats, 'boss');
    }
    return createEnemy(count === 1 ? 'Enemy' : `Enemy ${index + 1}`, stats);
  });
  enemyLine.replaceChildren(...enemies.map(enemy => enemy.view));
  return enemies;
}

function createEnemy(name, stats, kind = 'normal', savedEnemy) {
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
    if (!pending || enemy.health === 0) return;
    if (pending.item === 'boulder') useBoulder(enemy);
    else playTurn(pending.index, pending.restoreFocus, enemy);
  });
  if (savedEnemy) {
    const { side, ...values } = savedEnemy;
    Object.assign(enemy, values, { lastEmpower: values.lastEmpower ?? -Infinity });
    if (side) view.dataset.side = side;
  } else {
    prepareEnemyTurn(enemy);
  }
  return enemy;
}

function shuffle(pile, random = Math.random) {
  for (let index = pile.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [pile[index], pile[swapIndex]] = [pile[swapIndex], pile[index]];
  }
  return pile;
}

function createFloorPlan(seed) {
  let value = seed;
  function random() {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  }
  const plan = buildFloorPlan(fixedFloors, random);
  if (Object.values(plan).some(floor => floor.kind === 'shop')) return plan;
  return buildFloorPlan({ ...fixedFloors, [fallbackShopFloor]: { kind: 'shop' } }, random, plan);
}

function buildFloorPlan(requiredFloors, random, previousPlan) {
  const plan = {};

  function placeFloor(floor, fightsInBlock, fightStreak, shopStreak) {
    if (floor > bossFloor) return true;
    const required = requiredFloors[floor];
    const preferred = previousPlan?.[floor];
    const room = { kind: previousPlan || shopStreak >= maximumShopStreak || random() >= 0.5 ? 'rest' : 'shop' };
    const fight = preferred?.kind === 'fight' ? preferred :
      { kind: 'fight', enemies: 1 + Math.floor(random() * 3) };
    const options = required ? [required] :
      (previousPlan ? (preferred.kind === 'fight' ? [fight, room] : [room, fight]) : shuffle([fight, room], random));
    const remainingInBlock = (floorsPerBlock - floor % floorsPerBlock) % floorsPerBlock;

    for (const option of options) {
      const isFight = option.kind === 'fight' || option.kind === 'boss';
      const nextStreak = isFight ? fightStreak + 1 : 0;
      const nextShopStreak = option.kind === 'shop' ? shopStreak + 1 : 0;
      const nextFightCount = fightsInBlock + Number(isFight);
      if (nextStreak > maximumFightStreak || nextShopStreak > maximumShopStreak ||
          nextFightCount + remainingInBlock < minimumFightsPerBlock) continue;
      plan[floor] = option;
      if (placeFloor(floor + 1, remainingInBlock === 0 ? 0 : nextFightCount, nextStreak, nextShopStreak)) return true;
    }
    return false;
  }

  placeFloor(1, 0, 0, 0);
  return plan;
}

function currentFloorKind() {
  return run.floorPlan[run.floor].kind;
}

function refillHand() {
  state.drawPile = shuffle([...state.drawPile, ...state.discard]);
  state.discard = [];
  while (state.hand.length < handSizeLimit && state.drawPile.length > 0) {
    state.hand.push(state.drawPile.pop());
  }
  sortHandByType();
}

function sortHandByType() {
  state.hand.sort((left, right) => handTypeOrder.indexOf(left.type) - handTypeOrder.indexOf(right.type));
}

function updateHandPan(event) {
  const slot = hand.firstElementChild;
  if (event.pointerType !== 'mouse' || hand.hidden || !slot || hand.scrollWidth <= hand.clientWidth) {
    handPanDirection = 0;
    return;
  }

  const bounds = hand.getBoundingClientRect();
  const insideStrip = event.clientX >= bounds.left && event.clientX <= bounds.right &&
    event.clientY >= bounds.bottom - slot.offsetHeight && event.clientY <= bounds.bottom;
  const position = (event.clientX - bounds.left) / bounds.width;
  handPanDirection = 0;
  if (insideStrip && position < 0.4) handPanDirection = (position - 0.4) / 0.4;
  if (insideStrip && position > 0.6) handPanDirection = (position - 0.6) / 0.4;
  if (handPanDirection !== 0 && handPanFrame === undefined) {
    previousHandPanTime = undefined;
    handPanFrame = requestAnimationFrame(panHand);
  }
}

function panHand(now) {
  handPanFrame = undefined;
  if (hand.hidden || handPanDirection === 0) return;

  const maximum = hand.scrollWidth - hand.clientWidth;
  const elapsed = Math.min(now - (previousHandPanTime ?? now - 16), 32);
  previousHandPanTime = now;
  const distance = Math.max(1, Math.abs(handPanDirection) * elapsed * 1.7);
  hand.scrollLeft = Math.max(0, Math.min(maximum, hand.scrollLeft + Math.sign(handPanDirection) * distance));
  const atEdge = handPanDirection < 0 ? hand.scrollLeft === 0 : hand.scrollLeft >= maximum;
  if (!atEdge) handPanFrame = requestAnimationFrame(panHand);
}

function prepareShopStock() {
  if (stockedFloor === run.floor) return;
  stockedFloor = run.floor;
  shopStock = [1, 2, 3].map(slot => {
    const options = shopItems.filter(item => item.slot === slot);
    return options[Math.floor(Math.random() * options.length)];
  });
  quillUsesOnFloor = 0;
  soldItems.clear();
  const alternatives = armoryUpgrades.filter(item => item !== armoryOffer);
  const unowned = alternatives.filter(item => !run.armoryItems.includes(item));
  const eligible = unowned.length > 0 ? unowned : alternatives;
  armoryOffer = eligible[Math.floor(Math.random() * eligible.length)];
}

function openShop(vendor) {
  activeVendor = vendor;
  document.querySelector('#shop-heading').textContent = vendor === 'armory' ? 'The Armory' : `Floor ${run.floor} Shop`;
  floorScene.hidden = true;
  shop.hidden = false;
  shopStatus.textContent = vendor === 'armory' ? 'Spend coins to buy permanent upgrades.' : 'Spend coins for items.';
  renderShop();
  renderInventory();
  closeShop.focus();
}

function restPlayer() {
  if (floorScene.hidden || currentFloorKind() !== 'rest' || state.playerHealth >= maxHealth) return;
  const recovered = Math.min(restHealing, maxHealth - state.playerHealth);
  state.playerHealth += recovered;
  moveToNextFloor();
}

function hasUnupgradedCards() {
  return run.deck.some(card => card.modifiers.length === 0);
}

function focusAtRestFloor() {
  if (floorScene.hidden || currentFloorKind() !== 'rest' || !hasUnupgradedCards()) return;
  openDeckPicker('focus');
}

function openDeckPicker(action) {
  deckPickerAction = action;
  modifierOffers.clear();
  const headings = { quill: quillAndInk.name, blank: 'Blank Card', rusty: 'Rusty Scissors', focus: 'Focus' };
  document.querySelector('#deck-picker-heading').textContent = headings[action] ?? 'Card Upgrader';
  showUpgradeDeck();
  upgradePicker.showModal();
}

function renderDeckCards(container, selectCard) {
  container.replaceChildren(...run.deck.flatMap((card, index) => {
    if (deckPickerAction === 'quill' && card.modifiers.length === 0) return [];
    if (['upgrade', 'focus'].includes(deckPickerAction) && card.modifiers.length > 0) return [];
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
  const prompts = {
    blank: 'Choose a card to duplicate.',
    rusty: 'Choose a card to destroy.',
    quill: 'Choose a modified card to change.'
  };
  upgradeStatus.textContent = prompts[deckPickerAction] ?? 'Choose a card that has not been upgraded.';
  const selectCard = ['blank', 'rusty'].includes(deckPickerAction) ? useDeckItem : showModifierOptions;
  renderDeckCards(upgradeDeck, selectCard);
}

function showModifierOptions(deckIndex) {
  const card = run.deck[deckIndex];
  const remodifying = deckPickerAction === 'quill';
  if (!card || (card.modifiers.length > 0) !== remodifying) return;
  const available = modifiersByType[card.type]?.filter(modifier =>
    !card.modifiers.some(current => current.id === modifier.id)
  );
  if (!available?.length) {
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
  const remodifying = deckPickerAction === 'quill';
  if (!card || (card.modifiers.length > 0) !== remodifying ||
      !modifierOffers.get(deckIndex)?.includes(modifier)) return;
  if (remodifying) {
    if (!canUseQuill()) return;
    run.gold -= quillPrice();
    quillUsesOnFloor++;
    goldAmount.textContent = run.gold;
  } else if (deckPickerAction === 'upgrade') {
    if (!canUseItem('upgrade')) return;
    run.inventory.upgrade--;
  }
  card.name = card.name.replace(/^Basic /, '');
  card.modifiers = [modifier];
  upgradePicker.close();
  const message = `${card.name}: ${modifier.text}.`;
  if (deckPickerAction === 'focus') {
    moveToNextFloor();
  } else if (currentFloorKind() === 'shop') {
    shopStatus.textContent = message;
    if (remodifying) renderShop();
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
  const isArmory = activeVendor === 'armory';
  const stock = isArmory ? [armoryOffer] : shopStock;
  const buttons = stock.map(item => {
    const owned = isArmory && run.armoryItems.includes(item);
    const sold = owned || soldItems.has(item.id);
    const cost = isArmory ? armoryPrices[run.armoryItems.length] : item.cost;
    const status = owned ? 'Owned' : (sold ? 'Sold' : '');
    return createShopTile(item, cost, sold || run.gold < cost, () => buyItem(item), status);
  });
  shopItemList.replaceChildren(...buttons);
  quillService.hidden = isArmory;
  if (!isArmory) {
    quillService.replaceChildren(createShopTile(quillAndInk, quillPrice(), !canUseQuill(), () => openDeckPicker('quill')));
  }
}

function createShopTile(item, cost, disabled, onSelect, status = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.disabled = disabled;
  const price = document.createElement('span');
  price.className = 'shop-price';
  if (status) {
    price.textContent = status;
  } else {
    const coin = document.createElement('span');
    coin.className = 'gold-coin';
    coin.setAttribute('aria-hidden', 'true');
    price.append(coin, String(cost));
    price.setAttribute('aria-label', `${cost} gold`);
  }
  button.append(createItemIcon(item), price);
  button.addEventListener('click', onSelect);
  const priceLabel = status || `${cost} gold`;
  return itemWithTooltip(button, item, item.description, `${item.name}. ${item.description}. ${priceLabel}.`);
}

function quillPrice() {
  return quillBaseCost + quillUsesOnFloor * quillCostIncrease;
}

function canUseQuill() {
  return !shop.hidden && activeVendor === 'items' && currentFloorKind() === 'shop' &&
    run.gold >= quillPrice() && run.deck.some(card => card.modifiers.length > 0);
}

function buyItem(item) {
  const isArmory = activeVendor === 'armory';
  const cost = isArmory ? armoryPrices[run.armoryItems.length] : item.cost;
  if (currentFloorKind() !== 'shop' || soldItems.has(item.id) || cost === undefined || run.gold < cost) return;
  if (isArmory) {
    if (item !== armoryOffer || run.armoryItems.includes(item)) return;
    run.armoryItems.push(item);
  } else {
    if (!shopStock.includes(item)) return;
    run.inventory[item.id]++;
  }
  run.gold -= cost;
  soldItems.add(item.id);
  goldAmount.textContent = run.gold;
  shopStatus.textContent = `Purchased ${item.name}.`;
  renderShop();
  renderInventory();
}

function canUseItem(id) {
  if (run.inventory[id] <= 0 || (id === 'smoke' && run.floor === bossFloor)) return false;
  if (id === 'upgrade' && !hasUnupgradedCards()) return false;
  if (id === 'rusty' && run.deck.length <= 1) return false;
  if (['upgrade', 'blank', 'rusty'].includes(id) && currentFloorKind() === 'shop' &&
      (!shop.hidden || !floorScene.hidden)) return true;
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
    button.dataset.item = item.id;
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
  armoryInventory.replaceChildren(...run.armoryItems.map(item => {
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.disabled = true;
    badge.append(createItemIcon(item));
    return itemWithTooltip(badge, item, item.description, `${item.name}. ${item.description}. Always active.`);
  }));
}

function useItem(id) {
  if (!canUseItem(id)) return;
  if (['upgrade', 'blank', 'rusty'].includes(id)) {
    openDeckPicker(id);
    return;
  }
  if (id === 'boulder') {
    const targets = livingEnemies();
    if (targets.length === 1) {
      useBoulder(targets[0]);
    } else {
      state.pendingCard = { item: id };
      renderEncounter('Select an enemy to defeat with the Boulder.');
      targets[0].model.focus({ preventScroll: true });
    }
    return;
  }

  run.inventory[id]--;
  if (id === 'smoke') {
    battlefield.hidden = true;
    hand.hidden = true;
    skipFloorButton.disabled = true;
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

function useDeckItem(deckIndex) {
  const card = run.deck[deckIndex];
  if (!card || !canUseItem(deckPickerAction)) return;
  const inBattle = !battlefield.hidden && !hand.hidden;
  const duplicate = deckPickerAction === 'blank';
  run.inventory[deckPickerAction]--;

  if (duplicate) {
    const copy = { ...card, modifiers: [...card.modifiers] };
    if (inBattle) state.drawPile.push({ ...copy, deckIndex: run.deck.length });
    run.deck.push(copy);
  } else {
    run.deck.splice(deckIndex, 1);
    if (inBattle) {
      for (const pile of ['hand', 'drawPile', 'discard']) {
        state[pile] = state[pile].filter(entry => entry.deckIndex !== deckIndex);
        state[pile].forEach(entry => {
          if (entry.deckIndex > deckIndex) entry.deckIndex--;
        });
      }
    }
  }

  upgradePicker.close();
  const message = duplicate ? `Duplicated ${card.name}.` : `Destroyed ${card.name}.`;
  if (inBattle) {
    renderEncounter(message);
  } else {
    shopStatus.textContent = message;
    renderInventory();
  }
}

function readSavedRun() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    return saved?.run?.floorPlan?.[saved.run.floor] && saved.state && saved.room ? saved : null;
  } catch {
    return null;
  }
}

function saveAndLeave() {
  const enemies = state.enemies?.map(({ view, model, ...enemy }) => ({
    ...enemy, side: view?.dataset.side ?? enemy.side
  }));
  const snapshot = {
    run: { ...run, armoryItems: run.armoryItems.map(item => item.id) },
    state: { ...state, enemies },
    stock: {
      floor: stockedFloor, items: shopStock.map(item => item.id), armory: armoryOffer?.id,
      sold: [...soldItems], vendor: activeVendor, quillUses: quillUsesOnFloor
    },
    room: {
      battlefieldHidden: battlefield.hidden, handHidden: hand.hidden, endTurnHidden: endTurnButton.hidden,
      nextFloorVisible: !nextFloorButton.hidden, shopOpen: !shop.hidden, skipDisabled: skipFloorButton.disabled,
      message: combatStatus.textContent, shopMessage: shopStatus.textContent
    }
  };
  try {
    localStorage.setItem(saveKey, JSON.stringify(snapshot));
  } catch {
    saveStatus.textContent = 'Could not save in this browser. Your game is still paused.';
    return;
  }
  window.location.reload();
}

function restoreRun(saved) {
  Object.assign(run, saved.run, {
    armoryItems: saved.run.armoryItems.map(id => armoryUpgrades.find(item => item.id === id)).filter(Boolean)
  });
  stockedFloor = saved.stock.floor;
  shopStock = saved.stock.items.map(id => shopItems.find(item => item.id === id)).filter(Boolean);
  armoryOffer = armoryUpgrades.find(item => item.id === saved.stock.armory);
  soldItems.clear();
  saved.stock.sold.forEach(id => soldItems.add(id));
  activeVendor = saved.stock.vendor;
  quillUsesOnFloor = saved.stock.quillUses;
  goldAmount.textContent = run.gold;
  startEncounter(saved);
}

function openTowerMap() {
  let currentFloor;
  const entries = [];
  for (let number = bossFloor; number >= 1; number--) {
    const floor = run.floorPlan[number];
    const entry = document.createElement('li');
    entry.className = 'map-floor';
    entry.dataset.kind = floor.kind;
    const label = document.createElement('strong');
    label.textContent = `Floor ${number}`;
    const details = document.createElement('span');
    const descriptions = {
      fight: floor.enemies === 1 ? 'Fight · One enemy' : `Fight · ${floor.enemies} enemies`,
      rest: 'Rest / Focus',
      shop: 'Item Shop / Armory',
      boss: 'Final Boss'
    };
    details.textContent = descriptions[floor.kind];
    if (number === run.floor) {
      entry.setAttribute('aria-current', 'location');
      currentFloor = entry;
    }
    entry.append(label, details);
    entries.push(entry);
  }
  towerMapFloors.replaceChildren(...entries);
  towerMap.showModal();
  currentFloor?.scrollIntoView({ block: 'center' });
}

function startEncounter(saved) {
  clearTimeout(enemyResponseTimer);
  enemyResponseTimer = undefined;
  pauseButton.disabled = false;
  skipFloorButton.hidden = run.floor === bossFloor;
  skipFloorButton.disabled = false;
  floorNumber.textContent = `Floor ${run.floor}`;
  nextFloorButton.hidden = true;
  const floorKind = currentFloorKind();
  const hasFight = floorKind === 'fight' || floorKind === 'boss';
  castleScene.classList.toggle('boss-room', run.floor === bossFloor);
  hand.scrollLeft = 0;
  battlefield.hidden = !hasFight;
  hand.hidden = !hasFight;
  endTurnButton.hidden = !hasFight;
  cancelTargetingButton.hidden = true;
  shop.hidden = true;
  const hasShop = floorKind === 'shop';
  if (hasShop) prepareShopStock();
  const hasRest = floorKind === 'rest';
  floorScene.hidden = !hasShop && !hasRest;
  shopWagon.hidden = !hasShop;
  armoryWagon.hidden = !hasShop;
  restButton.hidden = !hasRest;
  focusButton.hidden = !hasRest;
  if (saved) Object.assign(state, saved.state);
  if (!hasFight) {
    if (!floorScene.hidden) {
      combatStatus.classList.add('visually-hidden');
      restButton.querySelector('.scene-description').textContent = `Recover up to ${restHealing} HP`;
      restButton.setAttribute('aria-disabled', state.playerHealth >= maxHealth);
      focusButton.setAttribute('aria-disabled', !hasUnupgradedCards());
      floorDoorway.focus({ preventScroll: true });
    } else {
      showFloorExit(run.floor < bossFloor ? 'No encounter on this floor.' : 'Tower complete.');
    }
    renderInventory();
    if (saved?.room.shopOpen) {
      openShop(activeVendor);
      shopStatus.textContent = saved.room.shopMessage;
    }
    return;
  }

  if (saved) {
    enemyLine.dataset.count = run.floor === bossFloor ? bossStats.summonCount + 1 : state.enemies.length;
    state.enemies = state.enemies.map(enemy => createEnemy(enemy.name, enemy, enemy.kind, enemy));
    enemyLine.replaceChildren(...state.enemies.map(enemy => enemy.view));
    battlefield.hidden = saved.room.battlefieldHidden;
    hand.hidden = saved.room.handHidden;
    endTurnButton.hidden = saved.room.endTurnHidden;
    renderEncounter(saved.room.message);
    skipFloorButton.disabled = saved.room.skipDisabled;
    if (saved.room.nextFloorVisible) showFloorExit(saved.room.message);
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
  healFromCane();
  refillHand();
  renderEncounter('Play cards or end your turn.');
}

function showFloorExit(message) {
  combatStatus.textContent = message;
  combatStatus.classList.remove('visually-hidden');
  if (run.floor < bossFloor) {
    nextFloorButton.setAttribute('aria-label', `Next floor: Floor ${run.floor + 1}`);
    nextFloorButton.hidden = false;
    nextFloorButton.focus({ preventScroll: true });
  }
}

function completeFloor() {
  pauseButton.disabled = true;
  hand.hidden = true;
  renderInventory();
  skipFloorButton.disabled = true;
  endTurnButton.hidden = true;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  setTimeout(() => {
    const reward = encounterGoldReward();
    run.gold += reward;
    goldAmount.textContent = run.gold;
    const completion = run.floor === bossFloor ? 'Tower complete.' : `Floor ${run.floor} complete.`;
    showFloorExit(reward > 0 ? `${completion} You earned ${reward} gold.` : completion);
    pauseButton.disabled = false;
  }, reducedMotion ? 0 : enemyFadeDuration);
}

function encounterGoldReward() {
  if (run.floor === bossFloor) return 0;
  const tier = run.floor >= 7 ? 2 : (run.floor >= 4 ? 1 : 0);
  const defeated = state.enemies.filter(enemy => enemy.health === 0).length;
  return Math.round(goldPerEnemy * goldTierBoost ** tier) * defeated;
}

async function moveToNextFloor() {
  if (floorChanging || run.floor >= bossFloor) return;
  floorChanging = true;
  pauseButton.disabled = true;
  skipFloorButton.disabled = true;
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
  run.floorEntryHealth = state.playerHealth ?? run.floorEntryHealth;
  floorChanging = false;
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
  pauseButton.disabled = floorChanging || enemyResponseTimer !== undefined;
  skipFloorButton.disabled = floorChanging || enemyResponseTimer !== undefined || state.pendingCard !== null;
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

function cardDamage(card, includeArmory = true) {
  const base = baseCardDamage(card);
  const rockBonus = card.type === 'rock' ? state.rockDamageBonus : 0;
  const attack = base > 0 ? base + rockBonus + (run.buffTurns > 0 ? buffPotionDamage : 0) : 0;
  const shieldDamage = Math.floor((state.playerShield + cardShieldGain(card)) / 2) *
    modifierValue(card, 'paper-shield-damage');
  const total = attack + shieldDamage;
  return total + (includeArmory && total > 0 ? armoryBonus('fist') : 0);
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

function bindCardTouchPreview(button) {
  let holdTimer;
  let touchStart;
  let revealedOnThisPress = false;

  function stopHold() {
    clearTimeout(holdTimer);
    holdTimer = undefined;
  }

  button.addEventListener('pointerdown', event => {
    stopHold();
    revealedOnThisPress = false;
    touchStart = event.pointerType === 'touch' ? event : undefined;
    if (!touchStart) return;

    holdTimer = setTimeout(() => {
      if (!button.isConnected || button.disabled) return;
      hand.querySelector('[data-preview]')?.removeAttribute('data-preview');
      button.setAttribute('data-preview', '');
      revealedOnThisPress = true;
    }, cardPreviewHoldDuration);
  });

  button.addEventListener('pointermove', event => {
    if (holdTimer === undefined || event.pointerId !== touchStart?.pointerId) return;
    if (Math.hypot(event.clientX - touchStart.clientX, event.clientY - touchStart.clientY) > cardPreviewMoveTolerance) {
      stopHold();
    }
  });
  button.addEventListener('pointerup', stopHold);
  button.addEventListener('pointercancel', stopHold);
  button.addEventListener('contextmenu', event => {
    if (touchStart) event.preventDefault();
  });

  return event => {
    const touchClick = event.pointerType === 'touch' || (touchStart && event.detail !== 0);
    return !touchClick || (button.hasAttribute('data-preview') && !revealedOnThisPress);
  };
}

function dismissCardPreview(event) {
  dismissingCardPreview = false;
  if (event.pointerType !== 'touch') return;
  const preview = hand.querySelector('[data-preview]');
  if (!preview || preview.contains(event.target)) return;

  preview.removeAttribute('data-preview');
  dismissingCardPreview = true;
  event.preventDefault();
  event.stopPropagation();
}

function createCardButton(card, index) {
  const button = document.createElement('button');
  button.className = 'hand-card';
  button.type = 'button';
  button.disabled = enemyResponseTimer !== undefined || state.pendingCard !== null ||
    livingEnemies().length === 0 || state.playerHealth === 0;
  renderCardFace(button, card, cardDamage(card));
  const canPlay = bindCardTouchPreview(button);

  button.addEventListener('click', event => {
    if (!canPlay(event)) return;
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
  state.rockDamageBonus += modifierValue(card, 'rock-attack');
  const damage = cardDamage(card, false);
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
    const attack = allEnemyDamage + (primary ? damage + bonus : 0);
    const total = attack + (attack > 0 || (primary && pierce > 0) ? armoryBonus('fist') : 0);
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
  if (drawn > 0) sortHandByType();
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
    const result = `${enemy.name} attacked for ${damage}. You blocked ${blocked} and lost ${healthDamage} HP.`;
    return result;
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
  const fallback = endTurnButton.disabled ? towerMapButton : endTurnButton;
  (next && !next.disabled ? next : fallback).focus({ preventScroll: true });
}

function cancelTargeting() {
  const pending = state.pendingCard;
  if (!pending) return;
  state.pendingCard = null;
  renderEncounter('Targeting canceled. Choose a card or end your turn.');
  if (pending.item) {
    inventory.querySelector('[data-item="boulder"]')?.focus({ preventScroll: true });
  } else {
    focusHandOrEndTurn(pending.index, true);
  }
}

function useBoulder(target) {
  if (run.inventory.boulder <= 0 || target.health === 0) return;
  state.pendingCard = null;
  run.inventory.boulder--;
  target.health = 0;
  const result = `The Boulder defeated ${target.name}.`;
  if (!settleVictory(result)) renderEncounter(result);
}

function settleVictory(result) {
  if (state.enemies.some(enemy => enemy.kind === 'boss' && enemy.health === 0)) {
    state.enemies.filter(enemy => enemy.kind === 'guard').forEach(guard => { guard.health = 0; });
  }
  if (livingEnemies().length === 0) {
    state.playerShield = 0;
    state.rockDamageBonus = 0;
    run.buffTurns = Math.max(0, run.buffTurns - 1);
    renderEncounter(`${result} Encounter cleared.`);
    completeFloor();
    return true;
  }
  return false;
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
  if (settleVictory(result)) return;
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
    state.rockDamageBonus = 0;
    run.buffTurns = Math.max(0, run.buffTurns - 1);
    if (state.playerHealth > 0) {
      state.turn++;
      healFromCane();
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

skipFloorButton.addEventListener('click', () => {
  if (!skipFloorButton.disabled && !skipFloorButton.hidden) moveToNextFloor();
});
towerMapButton.addEventListener('click', openTowerMap);
pauseButton.addEventListener('click', () => {
  handPanDirection = 0;
  saveStatus.textContent = '';
  pauseMenu.showModal();
});
document.querySelector('#save-and-leave').addEventListener('click', saveAndLeave);
document.addEventListener('pointerdown', dismissCardPreview, true);
document.addEventListener('click', event => {
  if (!dismissingCardPreview || (event.detail === 0 && event.pointerType !== 'touch')) return;
  dismissingCardPreview = false;
  event.preventDefault();
  event.stopPropagation();
}, true);
document.addEventListener('pointermove', updateHandPan);
window.addEventListener('blur', () => { handPanDirection = 0; });
document.addEventListener('pointerout', event => {
  if (!event.relatedTarget) handPanDirection = 0;
});
endTurnButton.addEventListener('click', endPlayerTurn);
cancelTargetingButton.addEventListener('click', cancelTargeting);
nextFloorButton.addEventListener('click', moveToNextFloor);
restButton.addEventListener('click', () => restPlayer());
focusButton.addEventListener('click', focusAtRestFloor);
shopWagon.addEventListener('click', () => openShop('items'));
armoryWagon.addEventListener('click', () => openShop('armory'));
floorDoorway.addEventListener('click', moveToNextFloor);
closeShop.addEventListener('click', () => {
  shop.hidden = true;
  floorScene.hidden = false;
  (activeVendor === 'armory' ? armoryWagon : shopWagon).focus({ preventScroll: true });
});
cancelUpgrade.addEventListener('click', () => {
  if (modifierOptions.hidden) upgradePicker.close();
});
upgradePicker.addEventListener('cancel', event => {
  if (!modifierOptions.hidden) event.preventDefault();
});
