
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

    if (lastPosition) {
        const distance = calculateDistance(
            lastPosition.latitude,
            lastPosition.longitude,
            current.latitude,
            current.longitude
        );

        if (distance < 100) {
            totalDistance += distance / 1000;
        }
    }

    lastPosition = current;
    distanceDisplay.textContent = totalDistance.toFixed(2) + " km";
    gpsStatus.textContent = "GPS conectado. ¡A correr!";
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
    pace: totalDistance > 0 ? duration / totalDistance : null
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