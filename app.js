// ================== CONFIG ==================
const AMADEUS_CLIENT_ID = "bepQDtAS8G8eeiHchEavoaQrEIPIpdGr";
const AMADEUS_CLIENT_SECRET = "H8faEC4ddox6wbyG";
const OPENWEATHER_API_KEY = "e6bc43bede71ec9ad0912ca76478b436";

let AMADEUS_ACCESS_TOKEN = null;

// ================== ELEMENTS ==================
const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("searchInput");
const destinationsList = document.getElementById("destinationsList");
const detailsView = document.getElementById("detailsView");
const itinerarySection = document.getElementById("itinerary");

let itinerary = [];
let currentDestination = null;

// ================== AMADEUS AUTH ==================
async function getAmadeusToken() {
  const url = "https://test.api.amadeus.com/v1/security/oauth2/token";
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: AMADEUS_CLIENT_ID,
    client_secret: AMADEUS_CLIENT_SECRET,
  });

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const data = await res.json();
  AMADEUS_ACCESS_TOKEN = data.access_token;
}

// ================== SEARCH DESTINATIONS ==================
async function searchDestinations(query) {
  if (!AMADEUS_ACCESS_TOKEN) {
    await getAmadeusToken();
  }

  const url = `https://test.api.amadeus.com/v1/reference-data/locations?subType=CITY&keyword=${encodeURIComponent(
    query
  )}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${AMADEUS_ACCESS_TOKEN}` },
  });

  const data = await res.json();
  return data.data || [];
}

// ================== RENDER DESTINATIONS ==================
function renderDestinations(list) {
  destinationsList.innerHTML = "";

  if (list.length === 0) {
    destinationsList.innerHTML = `<p class="message">No destinations found. Try another search.</p>`;
    return;
  }

  list.forEach((dest) => {
    const card = document.createElement("div");
    card.className = "destination-card";
    card.innerHTML = `
      <div class="destination-info">
        <h3>${dest.name}, ${dest.address.countryCode}</h3>
        <p>Type: ${dest.subType}</p>
      </div>
    `;

    // Show details on click
    card.addEventListener("click", () => {
      showDetails(dest);
    });

    destinationsList.appendChild(card);
  });
}

// ================== WEATHER API ==================
async function getWeather(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${OPENWEATHER_API_KEY}&units=metric`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.cod !== 200) return null;
  return {
    temp: data.main.temp,
    description: data.weather[0].description,
    icon: `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`,
  };
}

// ================== SHOW DETAILS ==================
async function showDetails(dest) {
  currentDestination = dest;
  detailsView.innerHTML = `<p>Loading details...</p>`;

  // Fetch weather
  const weather = await getWeather(dest.name);

  detailsView.innerHTML = `
    <h2>${dest.name}, ${dest.address.countryCode}</h2>
    ${
      weather
        ? `
      <h3>Current Weather</h3>
      <p>${weather.temp}°C, ${weather.description}</p>
      <img src="${weather.icon}" alt="weather icon" />
    `
        : `<p>Weather data not available</p>`
    }
    <button id="addToItineraryBtn">+ Add to Itinerary</button>
  `;

  // Add to itinerary
  document.getElementById("addToItineraryBtn").addEventListener("click", () => {
    addToItinerary(dest, weather);
  });
}

// ================== ITINERARY ==================
function addToItinerary(dest, weather) {
  itinerary.push({ ...dest, weather });
  renderItinerary();
}

function renderItinerary() {
  itinerarySection.innerHTML = `<h2>Your Itinerary</h2>`;

  if (itinerary.length === 0) {
    itinerarySection.innerHTML += `<p>No items added yet.</p>`;
    return;
  }

  itinerary.forEach((item, index) => {
    const div = document.createElement("div");
    div.className = "itinerary-item";
    div.innerHTML = `
      <span>${item.name}, ${item.address.countryCode}
        ${
          item.weather
            ? ` - ${item.weather.temp}°C, ${item.weather.description}`
            : ""
        }
      </span>
      <button>&times;</button>
    `;

    // Remove button
    const removeBtn = div.querySelector("button");
    removeBtn.addEventListener("click", () => {
      div.classList.add("removing");
      setTimeout(() => {
        itinerary.splice(index, 1);
        renderItinerary();
      }, 400);
    });

    itinerarySection.appendChild(div);
  });
}

// ================== EVENTS ==================
searchBtn.addEventListener("click", async () => {
  const query = searchInput.value.trim();
  if (!query) {
    destinationsList.innerHTML = `<p class="message">Please enter a destination to search.</p>`;
    return;
  }

  const results = await searchDestinations(query);
  renderDestinations(results);
});

searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") searchBtn.click();
});

// Init
renderItinerary();
