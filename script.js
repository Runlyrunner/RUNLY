
let gpsWatch = null;
let startTime = null;
let timerInterval = null;
let totalDistance = 0;
let lastPosition = null;

const startButton = document.getElementById("gpsStart");
const stopButton = document.getElementById("gpsStop");
const distanceDisplay = document.getElementById("distance");
const timerDisplay = document.getElementById("timer");
const paceDisplay = document.getElementById("pace");
const gpsStatus = document.getElementById("gpsStatus");

function calculateDistance(lat1, lon1, lat2, lon2) {
    const earthRadius = 6371000;
    const toRad = value => value * Math.PI / 180;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) ** 2;

    return earthRadius * 2 *
        Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function updateTimer() {
    const seconds = Math.floor((Date.now() - startTime) / 1000);

    const hours = String(Math.floor(seconds / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");

    timerDisplay.textContent = `${hours}:${minutes}:${secs}`;

    if (totalDistance > 0) {
        const paceSeconds = seconds / totalDistance * 1;
        const paceMinutes = Math.floor(paceSeconds / 60);
        const remainingSeconds = Math.floor(paceSeconds % 60);

        paceDisplay.textContent =
            `${paceMinutes}:${String(remainingSeconds).padStart(2, "0")} /km`;
    }
}

function handlePosition(position) {

    const current = position.coords;

    // Mostrar siempre la ubicación GPS
    updateMapPosition(position);

    // Filtrar posiciones poco precisas
    if (current.accuracy > 25) {
        gpsStatus.textContent = "Buscando señal GPS precisa...";
        return;
    }

    gpsStatus.textContent = "GPS conectado. ¡A correr!";

    if (lastPosition) {

        const distance = calculateDistance(
            lastPosition.latitude,
            lastPosition.longitude,
            current.latitude,
            current.longitude
        );

        // Ignorar pequeños movimientos del GPS
if (distance < 3) {
    return;
}

// Recuperar la posición tras un salto GPS
if (distance >= 100) {
    lastPosition = current;
    updateRoute(position, true);
    return;
}

        totalDistance += distance / 1000;
    }

    lastPosition = current;

    distanceDisplay.textContent =
        totalDistance.toFixed(2) + " km";

    updateRoute(position);
}

function handleGpsError(error) {
    const messages = {
        1: "Permiso de ubicación denegado.",
        2: "No se puede obtener tu ubicación.",
        3: "Se ha agotado el tiempo de espera del GPS."
    };

    gpsStatus.textContent = messages[error.code] || "Error de GPS.";
}

function startRun() {
    resetRunMap();
    if (!navigator.geolocation) {
        gpsStatus.textContent = "Tu navegador no admite GPS.";
        return;
    }

    if (!window.isSecureContext) {
        gpsStatus.textContent =
            "El GPS necesita una conexión segura HTTPS o localhost.";
        return;
    }

    totalDistance = 0;
    lastPosition = null;
    startTime = Date.now();

    distanceDisplay.textContent = "0.00 km";
    timerDisplay.textContent = "00:00:00";
    paceDisplay.textContent = "--:-- /km";

    startButton.disabled = true;
    stopButton.disabled = false;
    gpsStatus.textContent = "Buscando señal GPS...";

    timerInterval = setInterval(updateTimer, 1000);

    gpsWatch = navigator.geolocation.watchPosition(
        handlePosition,
        handleGpsError,
        {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 15000
        }
    );
}

function stopRun() {
    if (gpsWatch !== null) {
        navigator.geolocation.clearWatch(gpsWatch);
        gpsWatch = null;
    }

    clearInterval(timerInterval);
const duration = Math.floor((Date.now() - startTime) / 1000);

const run = {
    id: Date.now(),
    date: new Date().toISOString(),
    distance: totalDistance,
    duration: duration,
    pace: totalDistance > 0 ? duration / totalDistance : null,
    route: [...routeCoordinates]
};

try {
    const runs = JSON.parse(localStorage.getItem("runlyRuns") || "[]");
    runs.push(run);
    localStorage.setItem("runlyRuns", JSON.stringify(runs));
    renderHistory();
    updateStatistics();
    updateWeeklyChart();
    updateLastRun();
    alert("¡Carrera guardada correctamente!");
} catch (error) {
    alert("No se ha podido guardar la carrera.");
}
    startButton.disabled = false;
    stopButton.disabled = true;

    gpsStatus.textContent =
        "Carrera finalizada. Distancia: " +
        totalDistance.toFixed(2) + " km";
}

startButton.addEventListener("click", startRun);
stopButton.addEventListener("click", stopRun);
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(() => console.log("RUNLY: aplicación preparada"))
            .catch(error => console.error("Error de RUNLY:", error));
    });
}
/* HISTORIAL DE ENTRENAMIENTOS */

function formatRunTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    return [hours, minutes, secs]
        .map(n => String(n).padStart(2, "0"))
        .join(":");
}

function formatRunPace(pace) {
    if (!pace) return "--:--";

    const minutes = Math.floor(pace / 60);
    const seconds = Math.floor(pace % 60);

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function renderHistory() {
    const historyList = document.getElementById("historyList");

    if (!historyList) return;

    const runs = JSON.parse(
        localStorage.getItem("runlyRuns") || "[]"
    );

    if (runs.length === 0) {
        historyList.innerHTML =
            "<p>Todavía no hay entrenamientos.</p>";
        return;
    }

    historyList.innerHTML = runs.reverse().map(run => `
        <div class="history-card">
            <div class="history-card-header">
    <h3>🏃 Carrera</h3>

    <button
        class="delete-run-btn"
        onclick="deleteRun(${run.id})"
        aria-label="Eliminar entrenamiento">
        🗑️
    </button>
</div>

            <p class="history-date">
                ${new Date(run.date).toLocaleDateString("es-ES")}
            </p>

            <div class="history-stats">
                <div>
                    <span>DISTANCIA</span>
                    <strong>${run.distance.toFixed(2)} km</strong>
                </div>

                <div>
                    <span>TIEMPO</span>
                    <strong>${formatRunTime(run.duration)}</strong>
                </div>

                <div>
                    <span>RITMO</span>
                    <strong>${formatRunPace(run.pace)}</strong>
                </div>
            </div>
            <button class="view-run-btn"
    onclick="showRunDetails(${run.id})">
    VER ENTRENAMIENTO →
</button>
        </div>
    `).join("");
}

renderHistory();
/* NAVEGACIÓN DE RUNLY */

function showScreen(screenId) {
    const target = document.getElementById(screenId);

    if (!target || !target.classList.contains("app-screen")) {
        return;
    }

    document.querySelectorAll(".app-screen").forEach(screen => {
        screen.style.display = "none";
    });

    target.style.display = "";

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.toggle(
            "active",
            item.getAttribute("href") === "#" + screenId
        );
    });

    if (screenId === "historial") {
        renderHistory();
    }
if (screenId === "correr") {
    setTimeout(() => {
        initializeRunMap();
    }, 100);
}
    window.scrollTo(0, 0);
}

document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", event => {
        event.preventDefault();

        const screenId = item.getAttribute("href").substring(1);

        showScreen(screenId);
    });
});

showScreen("inicio");
/* ESTADÍSTICAS REALES */

function updateStatistics() {
    const runs = JSON.parse(
        localStorage.getItem("runlyRuns") || "[]"
    );

    const distance = runs.reduce(
        (sum, run) => sum + run.distance, 0
    );

    const duration = runs.reduce(
        (sum, run) => sum + run.duration, 0
    );

    const validRuns = runs.filter(run => run.distance > 0);

    const paceDuration = validRuns.reduce(
        (sum, run) => sum + run.duration, 0
    );

    const averagePace = distance > 0
        ? paceDuration / distance
        : null;

    document.getElementById("totalDistance").textContent =
        distance.toFixed(2) + " km";

    document.getElementById("totalTime").textContent =
        formatRunTime(duration);

    document.getElementById("averagePace").textContent =
        formatRunPace(averagePace) + " /km";
        document.getElementById("homeAveragePace").textContent =
    formatRunPace(averagePace);
}

updateStatistics();
/* GRÁFICO SEMANAL REAL */

function updateWeeklyChart() {
    const runs = JSON.parse(
        localStorage.getItem("runlyRuns") || "[]"
    );

    const monday = new Date();
    monday.setHours(0, 0, 0, 0);
    monday.setDate(
        monday.getDate() - (monday.getDay() + 6) % 7
    );

    const nextMonday = new Date(monday);
    nextMonday.setDate(monday.getDate() + 7);

    const dailyDistances = [0, 0, 0, 0, 0, 0, 0];
    const activeDays = new Set();

    let weeklyRuns = 0;
    let weeklyDistance = 0;

    runs.forEach(run => {
        const date = new Date(run.date);

        if (date >= monday && date < nextMonday) {
            const day = (date.getDay() + 6) % 7;

            dailyDistances[day] += run.distance;
            weeklyDistance += run.distance;
            weeklyRuns++;

            activeDays.add(day);
        }
    });

    const maxDistance = Math.max(...dailyDistances, 1);

    const bars = document.querySelectorAll(
        "#weeklyChart .chart-bar"
    );

    bars.forEach((bar, index) => {
        const distance = dailyDistances[index];
        bar.style.height =
            (distance / maxDistance * 85) + "%";

        bar.style.visibility =
            distance > 0 ? "visible" : "hidden";

        bar.title = distance.toFixed(2) + " km";
    });

    document.getElementById("weeklyDistance").textContent =
        weeklyDistance.toFixed(2) + " km";

    document.getElementById("weeklySummary").textContent =
        weeklyRuns + " entrenamientos · " +
        activeDays.size + " días activos";
        /* ACTUALIZAR PANTALLA DE INICIO */

document.getElementById("homeWeeklyDistance").textContent =
    weeklyDistance.toFixed(2);

document.getElementById("homeWeeklyRuns").textContent =
    weeklyRuns;

const weeklyGoal = 30;

const progressPercentage = Math.min(
    (weeklyDistance / weeklyGoal) * 100,
    100
);

document.getElementById("homeWeeklyProgress").style.width =
    progressPercentage + "%";
}

updateWeeklyChart();
/* ELIMINAR ENTRENAMIENTOS */

function deleteRun(runId) {
    const confirmed = confirm(
        "¿Seguro que quieres eliminar este entrenamiento?"
    );

    if (!confirmed) return;

    const runs = JSON.parse(
        localStorage.getItem("runlyRuns") || "[]"
    );

    const updatedRuns = runs.filter(
        run => run.id !== runId
    );

    localStorage.setItem(
        "runlyRuns",
        JSON.stringify(updatedRuns)
    );

    renderHistory();
    updateStatistics();
    updateWeeklyChart();
    updateLastRun();
}
/* ÚLTIMO ENTRENAMIENTO */

function updateLastRun() {
    const card = document.getElementById("lastRunCard");

    if (!card) return;

    const runs = JSON.parse(
        localStorage.getItem("runlyRuns") || "[]"
    );

    if (runs.length === 0) {
        card.innerHTML = `
            <p>Todavía no tienes entrenamientos.</p>
            <p>¡Sal a correr y registra tu primera carrera!</p>
        `;
        return;
    }

    const lastRun = runs[runs.length - 1];

    card.innerHTML = `
        <div class="last-run-header">
            <h3>🏃 Carrera</h3>
            <span>
                ${new Date(lastRun.date).toLocaleDateString("es-ES")}
            </span>
        </div>

        <div class="last-run-distance">
            <span>DISTANCIA</span>
            <strong>${lastRun.distance.toFixed(2)} km</strong>
        </div>

        <div class="last-run-stats">
            <div>
                <span>TIEMPO</span>
                <strong>${formatRunTime(lastRun.duration)}</strong>
            </div>

            <div>
                <span>RITMO MEDIO</span>
                <strong>${formatRunPace(lastRun.pace)} /km</strong>
            </div>
        </div>
    `;
}

updateLastRun();
/* MAPA GPS RUNLY */

let runMap = null;
let positionMarker = null;
let accuracyCircle = null;
let routeLine = null;
let routeCoordinates = [];
function initializeRunMap() {

    if (typeof L === "undefined") return;

    if (runMap) {
        runMap.invalidateSize();
        return;
    }

    runMap = L.map("runMap").setView(
        [41.3874, 2.1686],
        14
    );

    L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }
    ).addTo(runMap);
}
/* UBICACIÓN REAL EN EL MAPA */

function updateMapPosition(position) {

    initializeRunMap();

    if (!runMap) return;

    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const accuracy = position.coords.accuracy;

    const coordinates = [latitude, longitude];

    if (!positionMarker) {

        positionMarker = L.circleMarker(coordinates, {
            radius: 8,
            color: "#FFFFFF",
            weight: 3,
            fillColor: "#4285F4",
            fillOpacity: 1
        }).addTo(runMap);

        positionMarker.bindPopup("Tu ubicación");

        runMap.setView(coordinates, 17);

    } else {

        positionMarker.setLatLng(coordinates);

    }

    if (!accuracyCircle) {

        accuracyCircle = L.circle(coordinates, {
            radius: accuracy,
            color: "#4285F4",
            weight: 1,
            fillColor: "#4285F4",
            fillOpacity: 0.15
        }).addTo(runMap);

    } else {

        accuracyCircle.setLatLng(coordinates);
        accuracyCircle.setRadius(accuracy);

    }
}
/* DIBUJAR RECORRIDO GPS */

function updateRoute(position, newSegment = false) {

    const coordinates = [
        position.coords.latitude,
        position.coords.longitude
    ];

    if (newSegment || routeCoordinates.length === 0) {
        routeCoordinates.push([]);
    }

    routeCoordinates[routeCoordinates.length - 1]
        .push(coordinates);

    if (!runMap) return;

    if (!routeLine) {

        routeLine = L.polyline(routeCoordinates, {
            color: "#C6FF00",
            weight: 5,
            opacity: 1,
            lineJoin: "round"
        }).addTo(runMap);

    } else {

        routeLine.setLatLngs(routeCoordinates);

    }

    runMap.panTo(coordinates);
}
/* REINICIAR MAPA GPS */

function resetRunMap() {

    routeCoordinates = [];

    if (runMap) {

        if (routeLine) {
            runMap.removeLayer(routeLine);
        }

        if (positionMarker) {
            runMap.removeLayer(positionMarker);
        }

        if (accuracyCircle) {
            runMap.removeLayer(accuracyCircle);
        }

    }

    routeLine = null;
    positionMarker = null;
    accuracyCircle = null;
}
/* DETALLES DEL ENTRENAMIENTO */

function showRunDetails(runId) {

    const runs = JSON.parse(
        localStorage.getItem("runlyRuns") || "[]"
    );

    const run = runs.find(r => r.id === runId);

    if (!run) return;

    document.getElementById("detailDate").textContent =
        new Date(run.date).toLocaleDateString("es-ES");

    document.getElementById("detailDistance").textContent =
        run.distance.toFixed(2) + " km";

    document.getElementById("detailTime").textContent =
        formatRunTime(run.duration);

    document.getElementById("detailPace").textContent =
        formatRunPace(run.pace) + " /km";

    document.getElementById("detailMapMessage").textContent =
        "Visualización del recorrido pendiente.";

    showScreen("detalle");
    showSavedRoute(run);
}
/* MAPA DEL ENTRENAMIENTO GUARDADO */

let detailMap = null;

function showSavedRoute(run) {

    const mapContainer = document.getElementById("detailMap");
    const message = document.getElementById("detailMapMessage");

    if (detailMap) {
        detailMap.remove();
        detailMap = null;
    }

    const route = Array.isArray(run.route) ? run.route : [];

    // Compatibilidad con recorridos antiguos
    const segments = typeof route[0]?.[0] === "number"
        ? [route]
        : route;

    const points = segments.flat();

    if (points.length < 2) {
        mapContainer.style.display = "none";
        message.textContent =
            "Este entrenamiento no dispone de recorrido GPS.";
        return;
    }

    if (typeof L === "undefined") {
        mapContainer.style.display = "none";
        message.textContent = "Mapa no disponible.";
        return;
    }

    mapContainer.style.display = "block";
    message.textContent = "Tu recorrido GPS";

    detailMap = L.map("detailMap");

    L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }
    ).addTo(detailMap);

    const savedRoute = L.polyline(segments, {
        color: "#C6FF00",
        weight: 5,
        opacity: 1
    }).addTo(detailMap);

    // Marcador de inicio
    L.circleMarker(points[0], {
        radius: 8,
        color: "#FFFFFF",
        weight: 3,
        fillColor: "#22C55E",
        fillOpacity: 1
    }).addTo(detailMap).bindPopup("Inicio de la carrera");

    // Marcador de final
    L.circleMarker(points[points.length - 1], {
        radius: 8,
        color: "#FFFFFF",
        weight: 3,
        fillColor: "#EF4444",
        fillOpacity: 1
    }).addTo(detailMap).bindPopup("Final de la carrera");

    detailMap.invalidateSize();

    detailMap.fitBounds(savedRoute.getBounds(), {
        padding: [25, 25],
        maxZoom: 17
    });
}