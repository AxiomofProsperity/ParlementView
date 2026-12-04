const SEMICIRCLE = { width: 600, height: 320, margin: 10 };

async function loadCountry(countryId) {
  const response = await fetch(`data/${countryId}.json`);
  const data = await response.json();
  renderParliament(data);
}

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function renderParliament(data) {
  const view = document.getElementById("parliament-view");

  const partyRows = data.parties
    .map(
      (party) => `
      <li class="party-row" title="${party.name}">
        <span class="party-color" style="background:${party.color}"></span>
        <span class="party-name">${party.abbreviation}</span>
        <span class="party-seats">${party.seats}</span>
      </li>`,
    )
    .join("");

  view.innerHTML = `
    <div class="country-header">
      <h2 class="country-title">${data.country}</h2>
      <p class="country-subtitle">${data.parliament.name}</p>
      <p class="country-meta">${data.parliament.totalSeats} seats · election result ${formatDate(data.parliament.lastElectionDate)}</p>
    </div>
    <div class="country-body">
      <div class="semicircle" id="semicircle">
        <div class="seat-total">
          <strong>${data.parliament.totalSeats}</strong>
          <span>seats</span>
        </div>
      </div>
      <p class="seat-hint">Click a seat to see the party</p>
      <aside class="party-card" id="party-card" hidden></aside>
      <ul class="party-list">${partyRows}</ul>
      <p class="source">
        Source: <a href="${data.source.url}" target="_blank" rel="noopener">${data.source.name}</a>
        · last updated ${formatDate(data.source.lastUpdated)}
      </p>
    </div>
  `;

  renderSeats(data.parties, data.parliament.totalSeats);
}

function sortPartiesLeftToRight(parties) {
  const order = { links: 0, midden: 1, rechts: 2 };
  const SortedList = parties.toSorted(
    (a, b) => order[a.position] - order[b.position],
  );
  return SortedList;
}

function listSeats(parties) {
  let parliamentSeats = [];
  let n = 0;
  for (const party of parties) {
    for (let i = 0; i < party.seats; i++) {
      parliamentSeats[n] = party;
      n = n + 1;
    }
  }
  return parliamentSeats;
}

function seatLocation(n_seats, width, height, margin) {
  const n_rows = Math.round(Math.sqrt(n_seats) * 0.6);
  let radiusPerRow = [];
  let seatsPerRow = [];
  let centerX = width / 2;
  let centerY = height - margin;
  for (let i = 0; i < n_rows; i++) {
    let fraction = ((i / (n_rows - 1)) * 60 + 40) / 100;
    let radius = 0;
    if (width / 2 <= height) {
      radius = (width / 2 - margin) * fraction;
    } else {
      radius = (height - 2 * margin) * fraction;
    }
    radiusPerRow.push(radius);
  }
  // Calculating totalRadius
  let totalRadius = 0;
  for (let i = 0; i < n_rows; i++) {
    totalRadius = totalRadius + radiusPerRow[i];
  }
  // Calculating seats per row
  let seatsPerRowTotal = 0;
  for (let i = 0; i < n_rows; i++) {
    let n_seats_per_row = Math.round((radiusPerRow[i] / totalRadius) * n_seats);
    seatsPerRow.push(n_seats_per_row);
    seatsPerRowTotal = seatsPerRowTotal + n_seats_per_row;
  }
  // Correcting for missed seats due to rounding
  seatsPerRow[seatsPerRow.length - 1] =
    seatsPerRow[seatsPerRow.length - 1] + (n_seats - seatsPerRowTotal);
  // Calculating seatpositions
  let seatcounter = 0;
  let seatLocationArray = [];
  for (let n = 0; n < n_rows; n++) {
    for (let i = 0; i < seatsPerRow[n]; i++) {
      const angle = (i / (seatsPerRow[n] - 1)) * Math.PI;
      const x = centerX - radiusPerRow[n] * Math.cos(angle);
      const y = centerY - radiusPerRow[n] * Math.sin(angle);
      const position = [x, y, angle];
      seatcounter = seatcounter + 1;
      seatLocationArray.push(position);
    }
  }
  return seatLocationArray.toSorted((a, b) => a[2] - b[2]);
}

function seatSize(n_seats, width, height, margin) {
  const outerRadius = Math.min(width / 2 - margin, height - 2 * margin);
  const innerRadius = outerRadius * 0.4;
  const area = (Math.PI * (outerRadius ** 2 - innerRadius ** 2)) / 2;
  return Math.sqrt(area / n_seats) * 0.75;
}

function createSeatElement(party, x, y) {
  const seat = document.createElement("div");
  seat.className = "seat";
  seat.style.left = `${(x / SEMICIRCLE.width) * 100}%`;
  seat.style.top = `${(y / SEMICIRCLE.height) * 100}%`;
  seat.style.background = party.color;
  seat.title = party.name;
  seat.dataset.party = party.name;
  return seat;
}

const positionLabels = { links: "Left", midden: "Centre", rechts: "Right" };

function showPartyCard(party, totalSeats) {
  const card = document.getElementById("party-card");
  const percentage = ((party.seats / totalSeats) * 100).toFixed(1);

  card.innerHTML = `
    <div class="card-header">
      <span class="party-color" style="background:${party.color}"></span>
      <h3>${party.abbreviation}</h3>
    </div>
    ${party.name !== party.abbreviation ? `<p class="card-fullname">${party.name}</p>` : ""}
    <p class="card-seats"><strong>${party.seats}</strong> of ${totalSeats} seats (${percentage}%)</p>
    <div class="seat-bar"><span style="width:${percentage}%; background:${party.color}"></span></div>
    <dl class="card-facts">
      <dt>Position</dt>
      <dd>${positionLabels[party.position]}</dd>
    </dl>
  `;
  card.hidden = false;
}

function highlightParty(party) {
  document.querySelectorAll("#semicircle .seat").forEach((seat) => {
    seat.classList.toggle("dimmed", seat.dataset.party !== party.name);
  });
}

function renderSeats(parties, totalSeats) {
  const semicircle = document.getElementById("semicircle");
  const partiesLeftToRight = sortPartiesLeftToRight(parties);
  const parliamentSeats = listSeats(partiesLeftToRight);
  const { width, height, margin } = SEMICIRCLE;
  let seatLocations = seatLocation(parliamentSeats.length, width, height, margin);
  const size = seatSize(parliamentSeats.length, width, height, margin);
  semicircle.style.setProperty("--seat-size", `${(size / width) * 100}%`);
  parliamentSeats.forEach((party, i) => {
    const seat = createSeatElement(
      party,
      seatLocations[i][0],
      seatLocations[i][1],
    );
    seat.addEventListener("click", () => {
      showPartyCard(party, totalSeats);
      highlightParty(party);
    });
    semicircle.appendChild(seat);
  });
}

document.querySelectorAll(".country-button").forEach((button) => {
  button.addEventListener("click", () => {
    document
      .querySelectorAll(".country-button")
      .forEach((other) => other.removeAttribute("aria-current"));
    button.setAttribute("aria-current", "true");
    loadCountry(button.dataset.country);
  });
});
