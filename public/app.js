let sportsChart;
const API_BASE_URL = 'https://web-database-api.onrender.com';

// Reference [Week 13]: displaying loading status and error messages
function showStatus(message) {
  document.getElementById('statusText').textContent = message;
}

function showError(message) {
  document.getElementById('errorText').textContent = message;
}
// Reference [Week 5 DOM & Week 12 CRUD]: Build table rows via DOM nodes and Delete
function renderSportsTable(sports) {
  const tableBody = document.getElementById('tableBody');
  tableBody.innerHTML = '';

  sports.forEach((sport) => {
    const row = document.createElement('tr');

    [sport.sport_id, sport.sport, sport.score, sport.rating].forEach((value) => {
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
// Reference [Week 6 AJAX & Week 13]: Fetch list with loading and error
async function loadSports() {
  showStatus('Loading sports data...');
  showError('');

  try {
    const response = await fetch(`${API_BASE_URL}/api/sports`);
    const sports = await response.json();

    if (!response.ok) {
      throw new Error(sports.error || 'Failed to load sports data.');
    }

    renderSportsTable(sports);
    renderChart(sports);
    showStatus('');
  } catch (error) {
    showStatus('');
    showError(error.message || 'Unable to connect to the server.');
  }
}

// Reference [Week 6 AJAX & Week 12 CRUD]: Submit new sport
document.getElementById('addSportForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('');

  const sport = document.getElementById('sportInput').value;
  const score = Number(document.getElementById('scoreInput').value);

  try {
    const response = await fetch(`${API_BASE_URL}/api/sports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sport, score })
    });

    const result = await response.json();
    if (!response.ok) {
      showError(result.error || 'Could not add sport.');
      return;
    }

    event.target.reset();
    await loadSports();
  } catch (error) {
    showError('Network error while adding sport.');
  }
});

// Reference [Week 6 AJAX & Week 12 CRUD]: Handle row deletion
document.getElementById('tableBody').addEventListener('click', async (event) => {
  const button = event.target.closest('.delete-button');
  if (!button) {
    return;
  }

  showError('');

  try {
    const response = await fetch(`${API_BASE_URL}/api/sports/${button.dataset.id}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      const result = await response.json();
      showError(result.error || 'Could not delete sport.');
      return;
    }

    await loadSports();
  } catch (error) {
    showError('Network error while deleting sport.');
  }
});

loadSports();
