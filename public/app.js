let sportsChart;
const STORAGE_KEY = 'sports-scores';
const INITIAL_SPORTS = [
  { id: 1, sport_id: 1, sport: 'Racing', score: 75 },
  { id: 2, sport_id: 2, sport: 'Skateboard', score: 82 },
  { id: 3, sport_id: 3, sport: 'Football', score: 64 },
  { id: 4, sport_id: 4, sport: 'Tennis', score: 90 },
  { id: 5, sport_id: 5, sport: 'Basketball', score: 55 },
  { id: 6, sport_id: 6, sport: 'Baseball', score: 70 }
];

function showStatus(message) {
  document.getElementById('statusText').textContent = message;
}

function showError(message) {
  document.getElementById('errorText').textContent = message;
}

function getRating(score) {
  if (score >= 80) {
    return 'Excellent';
  }

  if (score < 60) {
    return 'Low';
  }

  return 'Good';
}

function saveSports(sports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sports));
}

function getSports() {
  const savedSports = localStorage.getItem(STORAGE_KEY);

  if (savedSports === null) {
    saveSports(INITIAL_SPORTS);
    return INITIAL_SPORTS.map((sport) => ({ ...sport }));
  }

  const sports = JSON.parse(savedSports);
  const isValid = Array.isArray(sports) && sports.every((sport) =>
    sport &&
    Number.isInteger(sport.id) &&
    Number.isInteger(sport.sport_id) &&
    typeof sport.sport === 'string' &&
    Number.isFinite(sport.score)
  );

  if (!isValid) {
    throw new Error("Saved sports data is invalid. Clear this site's local storage to reset it.");
  }

  return sports;
}

function renderSportsTable(sports) {
  const tableBody = document.getElementById('tableBody');
  tableBody.innerHTML = '';

  sports.forEach((sport) => {
    const row = document.createElement('tr');

    [sport.sport_id, sport.sport, sport.score, getRating(sport.score)].forEach((value) => {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.appendChild(cell);
    });

    const deleteCell = document.createElement('td');
    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Delete';
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.dataset.id = sport.id;
    deleteCell.appendChild(deleteButton);
    row.appendChild(deleteCell);
    tableBody.appendChild(row);
  });
}
function renderChart(sports) {
  if (sportsChart) {
    sportsChart.destroy();
  }

  sportsChart = new Chart(document.getElementById('sportsChart'), {
    type: 'bar',
    data: {
      labels: sports.map((sport) => sport.sport),
      datasets: [{
        label: 'Score',
        data: sports.map((sport) => sport.score),
        backgroundColor: '#2563eb'
      }]
    },
    options: {
      scales: {
        y: {
          beginAtZero: true,
          max: 100
        }
      }
    }
  });
}
function loadSports() {
  showError('');

  try {
    const sports = getSports();
    renderSportsTable(sports);
    renderChart(sports);
    showStatus('Sports are saved only in this browser.');
  } catch (error) {
    showError(error.message || 'Unable to load saved sports.');
  }
}

document.getElementById('addSportForm').addEventListener('submit', (event) => {
  event.preventDefault();
  showError('');

  const sport = document.getElementById('sportInput').value.trim();
  const score = Number(document.getElementById('scoreInput').value);

  try {
    const sports = getSports();

    if (sports.length >= 100) {
      throw new Error('The maximum of 100 sports has been reached.');
    }

    if (!sport || !Number.isFinite(score) || score < 0 || score > 100) {
      throw new Error('Please enter a sport name and a score between 0 and 100.');
    }

    const nextId = sports.reduce((highest, item) => Math.max(highest, item.id), 0) + 1;
    sports.push({
      id: nextId,
      sport_id: sports.length + 1,
      sport,
      score
    });

    saveSports(sports);
    event.target.reset();
    loadSports();
  } catch (error) {
    showError(error.message || 'Could not save sport in this browser.');
  }
});

document.getElementById('tableBody').addEventListener('click', (event) => {
  const button = event.target.closest('.delete-button');
  if (!button) {
    return;
  }

  showError('');

  try {
    const sports = getSports()
      .filter((sport) => String(sport.id) !== button.dataset.id)
      .map((sport, index) => ({ ...sport, sport_id: index + 1 }));

    saveSports(sports);
    loadSports();
  } catch (error) {
    showError(error.message || 'Could not delete sport from this browser.');
  }
});

loadSports();
