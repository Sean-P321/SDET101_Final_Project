const leaderboardDialog = document.querySelector('#leaderboard');
const leaderboardStatus = document.querySelector('#leaderboard-status');
const leaderboardEntries = document.querySelector('#leaderboard-entries');
const moreLeaderboard = document.querySelector('#more-leaderboard');
const clearDialog = document.querySelector('#submit-clear');
const clearForm = document.querySelector('#clear-form');
const clearStatus = document.querySelector('#clear-status');
let leaderboardCursor;
let leaderboardRequest;

async function loadLeaderboard(before) {
  leaderboardRequest?.abort();
  const request = new AbortController();
  leaderboardRequest = request;
  const query = before ? `?before=${encodeURIComponent(before)}` : '';
  if (!before) {
    leaderboardEntries.replaceChildren();
    moreLeaderboard.hidden = true;
  }
  leaderboardStatus.textContent = 'Loading clears…';
  moreLeaderboard.disabled = true;

  try {
    const response = await fetch(`/api/leaderboard${query}`, { signal: request.signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load the leaderboard.');

    for (const entry of data.entries) {
      const row = document.createElement('li');
      const details = document.createElement('details');
      const name = document.createElement('summary');
      name.textContent = entry.nickname;
      const deck = document.createElement('ul');
      for (const card of entry.deck) {
        const item = document.createElement('li');
        item.textContent = card;
        deck.append(item);
      }
      details.append(name, deck);
      row.append(details);
      leaderboardEntries.append(row);
    }
    leaderboardStatus.textContent = leaderboardEntries.children.length ? '' : 'No clears posted yet.';
    leaderboardCursor = data.nextCursor;
    moreLeaderboard.hidden = !leaderboardCursor;
  } catch (error) {
    if (error.name !== 'AbortError') leaderboardStatus.textContent = error.message || 'Could not load the leaderboard.';
  } finally {
    if (leaderboardRequest === request) moreLeaderboard.disabled = false;
  }
}

function openLeaderboard() {
  leaderboardDialog.showModal();
  loadLeaderboard();
}

const gameGuide = document.querySelector('#game-guide');
for (const button of document.querySelectorAll('.how-to-play, [data-open-guide]')) {
  button.addEventListener('click', () => gameGuide.showModal());
}
for (const button of document.querySelectorAll('[data-open-leaderboard]')) {
  button.addEventListener('click', openLeaderboard);
}
moreLeaderboard.addEventListener('click', () => loadLeaderboard(leaderboardCursor));

leaderboardOffer.addEventListener('click', () => {
  clearStatus.textContent = '';
  clearDialog.showModal();
});

clearForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = clearForm.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  clearStatus.textContent = 'Posting your clear…';

  try {
    const response = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runId: run.id,
        nickname: clearForm.elements.nickname.value,
        deck: run.deck.map(card => `${card.name} — ${cardDescription(card, baseCardDamage(card))}`)
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not post your clear.');
    run.leaderboardSubmitted = true;
    updateLeaderboardOffer();
    clearDialog.close();
    openLeaderboard();
  } catch (error) {
    clearStatus.textContent = error.message || 'Could not post your clear.';
  } finally {
    submit.disabled = false;
  }
});
