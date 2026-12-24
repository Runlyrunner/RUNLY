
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
