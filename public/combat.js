const cardTypes = [
  { name: 'Rock', damage: 20, shieldGain: 0, shieldDamage: 0 },
  { name: 'Paper', damage: 5, shieldGain: 10, shieldDamage: 0 },
  { name: 'Scissors', damage: 10, shieldGain: 0, shieldDamage: 25 }
];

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
const goldPerEnemy = 70;
const goldTierBoost = 1.05;
const maxHealth = 100;
const healthPotionHealing = 20;
const buffPotionDamage = 10;
const buffPotionTurns = 3;
const defensePotionShield = 25;
const cardUpgradeDamage = 5;
const shopFloors = new Set([3, 9]);
const restFloors = new Set([6, 10]);
const bossFloor = 11;
const restHealing = 40;
const shopItems = [
  { id: 'health', name: 'Green Health Potion', cost: 25, description: `Heal ${healthPotionHealing} HP`, color: '#78c993' },
  { id: 'buff', name: 'Red Buff Potion', cost: 35, description: `+${buffPotionDamage} damage for ${buffPotionTurns} turns`, color: '#ec8883' },
  { id: 'defense', name: 'Blue Defense Potion', cost: 30, description: `Gain ${defensePotionShield} shield`, color: '#96c9ef' },
  { id: 'upgrade', name: 'Card Upgrader', cost: 50, description: `Give one card +${cardUpgradeDamage} damage`, color: '#f4bd69' },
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
  turn: 1
};

const state = {};
const run = {
  floor: 1,
  gold: 0,
  floorEntryHealth: maxHealth,
  deck: cardTypes.flatMap(card => Array.from({ length: copiesPerCard }, () => ({ ...card }))),
  inventory: { health: 0, buff: 0, defense: 0, smoke: 99 },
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
const endTurnButton = document.querySelector('#end-turn');
const inventory = document.querySelector('.inventory');
const shop = document.querySelector('.shop');
const shopItemList = document.querySelector('.shop-items');
const shopStatus = document.querySelector('#shop-status');
const upgradePicker = document.querySelector('#upgrade-picker');
const upgradeCard = document.querySelector('#upgrade-card');
const confirmUpgrade = document.querySelector('#confirm-upgrade');
const restArea = document.querySelector('#rest-area');
const restButton = document.querySelector('#rest');
const focusButton = document.querySelector('#focus');
const focusDeck = document.querySelector('#focus-deck');
const restStatus = document.querySelector('#rest-status');

function livingEnemies() {
  return state.enemies.filter(enemy => enemy.health > 0);
}

function attackDamage(enemy) {
  const damage = enemy.attack + (enemy.empowered ? enemy.empoweredDamage : 0);
  const guardedBoss = enemy.kind === 'boss' && livingEnemies().some(fighter => fighter.kind === 'guard');
  return guardedBoss ? Math.round(damage / 2) : damage;
}

function createEnemies() {
  const count = enemyCounts[run.floor];
  enemyLine.dataset.count = count;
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
    summoned: false, acted: false, shieldTurn: 0,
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
  upgradePicker.hidden = true;
  shopStatus.textContent = 'Spend gold on items or upgrade a card in your deck.';
  renderShop();
}

function openRestArea() {
  document.querySelector('#rest-heading').textContent = `Floor ${run.floor}`;
  restButton.disabled = false;
  focusButton.disabled = false;
  focusDeck.hidden = true;
  combatStatus.classList.add('visually-hidden');
  restStatus.textContent = `Rest to recover up to ${restHealing} HP, or choose Focus to view your deck.`;
  restButton.focus({ preventScroll: true });
}

function restPlayer(prefix = '') {
  if (restButton.disabled) return;
  const recovered = Math.min(restHealing, maxHealth - state.playerHealth);
  state.playerHealth += recovered;
  restButton.disabled = true;
  focusButton.disabled = true;
  focusDeck.hidden = true;
  const message = `${prefix}Rested and recovered ${recovered} HP (${state.playerHealth}/${maxHealth}).`;
  restStatus.textContent = message;
  showFloorExit(message);
  combatStatus.classList.add('visually-hidden');
}

function previewDeck() {
  focusDeck.replaceChildren(...run.deck.map((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${card.name} ${index % copiesPerCard + 1}: ${cardDescription(card, card.damage)}`;
    button.addEventListener('click', () => restPlayer('Focus is not ready yet. '));
    return button;
  }));
  focusDeck.hidden = false;
  restStatus.textContent = 'Select one card from your deck.';
  focusDeck.firstElementChild.focus({ preventScroll: true });
}

function renderShop() {
  const buttons = shopStock.map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    const sold = soldItems.has(item.id);
    button.disabled = sold || run.gold < item.cost;
    const name = document.createElement('strong');
    name.style.color = item.color;
    name.textContent = item.name;
    const description = document.createElement('span');
    description.textContent = item.description;
    const price = document.createElement('span');
    price.textContent = sold ? 'Sold' : `${item.cost} gold`;
    button.append(name, description, price);
    button.addEventListener('click', () => {
      if (item.id === 'upgrade') {
        upgradeCard.replaceChildren(...run.deck.map((card, index) =>
          new Option(`${card.name} ${index % copiesPerCard + 1} (${card.damage} damage)`, index)
        ));
        upgradePicker.hidden = false;
        upgradeCard.focus();
      } else {
        buyItem(item);
      }
    });
    return button;
  });
  shopItemList.replaceChildren(...buttons);
}

function buyItem(item, card) {
  if (!shopFloors.has(run.floor) || soldItems.has(item.id) || run.gold < item.cost) return;
  if (item.id === 'upgrade') {
    card.damage += cardUpgradeDamage;
    upgradePicker.hidden = true;
  } else {
    run.inventory[item.id]++;
  }
  run.gold -= item.cost;
  soldItems.add(item.id);
  goldAmount.textContent = run.gold;
  shopStatus.textContent = card
    ? `${card.name} upgraded to ${card.damage} damage.`
    : `Purchased ${item.name}.`;
  renderShop();
}

function renderInventory() {
  const buttons = shopItems.filter(item => run.inventory[item.id] > 0).map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${item.name} ×${run.inventory[item.id]}`;
    button.title = item.description;
    button.disabled = enemyResponseTimer !== undefined || state.pendingCard !== null || state.playerHealth === 0 ||
      livingEnemies().length === 0 || (item.id === 'health' && state.playerHealth === maxHealth) ||
      (item.id === 'buff' && run.buffTurns > 0);
    button.addEventListener('click', () => useItem(item.id));
    return button;
  });

  if (run.buffTurns > 0) {
    const indicator = document.createElement('span');
    indicator.textContent = `Damage buff: ${run.buffTurns} turns left`;
    buttons.push(indicator);
  }
  inventory.replaceChildren(...buttons);
}

function useItem(id) {
  run.inventory[id]--;
  if (id === 'smoke') {
    battlefield.hidden = true;
    hand.hidden = true;
    inventory.hidden = true;
    resetButton.disabled = true;
    endTurnButton.hidden = true;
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

function startEncounter() {
  clearTimeout(enemyResponseTimer);
  enemyResponseTimer = undefined;
  floorNumber.textContent = `Floor ${run.floor}`;
  nextFloorButton.hidden = true;
  const hasFight = Boolean(enemyCounts[run.floor]);
  castleScene.classList.toggle('boss-room', run.floor === bossFloor);
  battlefield.hidden = !hasFight;
  hand.hidden = !hasFight;
  resetButton.hidden = !hasFight;
  endTurnButton.hidden = !hasFight;
  inventory.hidden = !hasFight;
  shop.hidden = !shopFloors.has(run.floor);
  restArea.hidden = !restFloors.has(run.floor);
  if (!hasFight) {
    if (!shop.hidden) {
      openShop();
      showFloorExit(`Floor ${run.floor} Shop.`);
      combatStatus.classList.add('visually-hidden');
    } else if (!restArea.hidden) {
      openRestArea();
    } else {
      showFloorExit(run.floor < floorCount ? 'No encounter on this floor.' : 'Tower complete.');
    }
    return;
  }

  Object.assign(state, startingState, {
    playerHealth: run.floorEntryHealth,
    drawPile: run.deck.map(card => ({ ...card })),
    hand: [],
    discard: [],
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
  inventory.hidden = true;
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
  nextFloorButton.hidden = true;
  battlefield.hidden = true;
  shop.hidden = true;
  restArea.hidden = true;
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
  bar.title = label;
}

function renderShield(badge, shield) {
  badge.textContent = shield;
  badge.setAttribute('aria-label', `${shield} shield`);
}

function renderEncounter(message) {
  renderHealthBar(playerHpBar, state.playerHealth, maxHealth);
  renderShield(playerShieldBadge, state.playerShield);
  state.enemies.forEach(renderEnemy);
  const showStatus = state.pendingCard !== null || livingEnemies().length === 0 || state.playerHealth === 0;
  endTurnButton.disabled = enemyResponseTimer !== undefined || showStatus;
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
  const values = {
    shield: enemy.shieldGain,
    heal: enemy.heal,
    discard: action.value,
    empower: enemy.empoweredDamage,
    summon: enemy.summonCount,
    guardBoss: enemy.shieldGain
  };
  const amount = enemy.action === 'attack' ? attackDamage(enemy) : values[enemy.action];
  const value = enemy.action === 'empower' ? `+${amount}` : (amount ?? action.label);
  enemyIntent.hidden = state.playerHealth === 0;
  enemyIntent.querySelector('.intent-icon').textContent = action.icon;
  enemyIntent.querySelector('.intent-value').textContent = value;
  enemyIntent.querySelector('.intent-countdown').textContent = enemy.cardsUntilAction;
  enemyIntent.dataset.action = enemy.action;
  enemyIntent.title = action.label;
  const actionDescription = amount === undefined ? action.label : `${action.label}, ${value}`;
  const timing = enemy.acted ? 'already acted this turn' : `${enemy.cardsUntilAction} cards until action`;
  enemyIntent.setAttribute('aria-label', `${enemy.name}: ${actionDescription}, ${timing}`);
}

function cardDamage(card) {
  return card.damage + (run.buffTurns > 0 ? buffPotionDamage : 0);
}

function cardDescription(card, damage) {
  const description = [`${damage} damage`];
  if (card.shieldGain > 0) description.push(`+${card.shieldGain} shield`);
  if (card.shieldDamage > 0) description.push(`+${card.shieldDamage} vs. shields`);
  if (card.targetsAll) description.push('Hits all enemies');
  return description.join(' · ');
}

function createCardButton(card, index) {
  const button = document.createElement('button');
  button.className = 'hand-card';
  button.type = 'button';
  button.disabled = enemyResponseTimer !== undefined || state.pendingCard !== null ||
    livingEnemies().length === 0 || state.playerHealth === 0;
  const name = document.createElement('strong');
  name.textContent = card.name;
  const details = document.createElement('span');
  details.textContent = cardDescription(card, cardDamage(card));
  button.append(name, details);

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
  const damage = cardDamage(card);
  state.playerShield += card.shieldGain;
  const enemies = card.targetsAll ? livingEnemies() : [target];
  const results = [`Played ${card.name}.`];
  if (damage > 0 || card.shieldDamage > 0) {
    results.push(...enemies.map(enemy => damageEnemy(enemy, damage, card.shieldDamage)));
  }
  if (card.shieldGain > 0) results.push(`You gained ${card.shieldGain} shield.`);
  return results.join(' ');
}

function damageEnemy(enemy, damage, shieldDamage) {
  const bonusShieldDamage = Math.min(enemy.shield, shieldDamage);
  enemy.shield -= bonusShieldDamage;
  const blocked = Math.min(enemy.shield, damage);
  enemy.shield -= blocked;
  const previousHealth = enemy.health;
  enemy.health = Math.max(0, enemy.health - (damage - blocked));
  if (enemy.kind === 'boss' && !enemy.healed && enemy.health <= enemy.healThreshold) {
    const healthDamage = previousHealth - enemy.healThreshold;
    enemy.health = enemy.healThreshold;
    const recovered = enemy.maxHealth - enemy.health;
    enemy.health = enemy.maxHealth;
    enemy.healed = true;
    enemy.action = 'summon';
    return `Boss took ${healthDamage} HP damage, immediately healed ${recovered} HP, and will summon guards.`;
  }
  const healthDamage = previousHealth - enemy.health;

  return `${enemy.name} took ${healthDamage} HP damage and lost ${blocked + bonusShieldDamage} shield.`;
}

function takeEnemyAction(enemy) {
  enemy.actionCount++;
  if (enemy.action === 'attack') {
    const damage = attackDamage(enemy);
    enemy.empowered = false;
    const blocked = Math.min(state.playerShield, damage);
    state.playerShield -= blocked;
    const healthDamage = Math.min(state.playerHealth, damage - blocked);
    state.playerHealth -= healthDamage;
    return `${enemy.name} attacked for ${damage}. You blocked ${blocked} and lost ${healthDamage} HP.`;
  }

  if (enemy.action === 'shield') {
    if (enemy.kind === 'boss') {
      enemy.shield += enemy.shieldGain;
    } else {
      enemy.shield = enemy.shieldGain;
      enemy.shieldTurn = state.turn;
    }
    return `${enemy.name} gained ${enemy.shieldGain} shield.`;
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
    enemyLine.dataset.count = state.enemies.length;
    return `Boss summoned ${guards.length} guards.`;
  }

  if (enemy.action === 'guardBoss') {
    const boss = state.enemies.find(fighter => fighter.kind === 'boss');
    boss.shield += enemy.shieldGain;
    return `${enemy.name} gave the boss ${enemy.shieldGain} shield.`;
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

function playTurn(index, restoreFocus, target) {
  state.pendingCard = null;
  const [card] = state.hand.splice(index, 1);
  state.discard.push(card);
  const result = playCard(card, target);
  if (state.enemies.some(enemy => enemy.kind === 'boss' && enemy.health === 0)) {
    state.enemies.filter(enemy => enemy.kind === 'guard').forEach(guard => { guard.health = 0; });
  }
  if (livingEnemies().length === 0) {
    state.playerShield = 0;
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
  const survivors = livingEnemies();
  for (const enemy of survivors) {
    if (enemy.kind !== 'boss' && enemy.shieldTurn < state.turn) enemy.shield = 0;
  }

  enemyResponseTimer = setTimeout(() => {
    enemyResponseTimer = undefined;
    const enemyResults = resolveEnemyActions(survivors.filter(enemy => !enemy.acted));
    state.playerShield = 0;
    run.buffTurns = Math.max(0, run.buffTurns - 1);
    if (state.playerHealth > 0) {
      state.turn++;
      refillHand();
      survivors.forEach(prepareEnemyTurn);
    }
    const outcome = state.playerHealth === 0 ? ' You were defeated.' : '';
    renderEncounter(`${enemyResults.join(' ')}${outcome}`);
    focusHandOrEndTurn(0, event.detail === 0);
  }, enemyResponseDelay);
  renderEncounter('Enemy turn.');
}

resetButton.addEventListener('click', startEncounter);
endTurnButton.addEventListener('click', endPlayerTurn);
nextFloorButton.addEventListener('click', moveToNextFloor);
restButton.addEventListener('click', () => restPlayer());
focusButton.addEventListener('click', previewDeck);
confirmUpgrade.addEventListener('click', () => {
  buyItem(shopItems.find(item => item.id === 'upgrade'), run.deck[Number(upgradeCard.value)]);
});
