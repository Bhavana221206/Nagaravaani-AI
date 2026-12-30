
/* ==========================================
   NAGARAVAANI AI - CIVIC COMPLAINT PLATFORM
   ========================================== */

// GLOBAL GPS LOCATION
let latitude = null;
let longitude = null;

// MAP VARIABLES
let complaintMap = null;
let locationMarker = null;


// ==========================================
// INITIALIZE COMPLAINT MAP
// ==========================================

if (
    document.getElementById("complaintMap") &&
    typeof L !== "undefined"
) {
    complaintMap = L.map("complaintMap").setView(
        [17.7, 83.2],
        13
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap contributors"
        }
    ).addTo(complaintMap);
}


// ==========================================
// GPS LOCATION CAPTURE
// ==========================================

const locationButton =
    document.getElementById("locationButton");

const locationStatus =
    document.getElementById("locationStatus");

const latitudeInput =
    document.getElementById("latitude");

const longitudeInput =
    document.getElementById("longitude");


if (locationButton) {

    locationButton.addEventListener("click", () => {

        if (locationStatus) {
            locationStatus.textContent =
                "Requesting GPS location...";
        }

        if (!navigator.geolocation) {

            if (locationStatus) {
                locationStatus.textContent =
                    "GPS is not supported by this browser.";
            }

            return;
        }

        navigator.geolocation.getCurrentPosition(

            (position) => {

                latitude = position.coords.latitude;
                longitude = position.coords.longitude;

                if (latitudeInput) {
                    latitudeInput.value = latitude;
                }

                if (longitudeInput) {
                    longitudeInput.value = longitude;
                }

                // Update map
                if (complaintMap) {

                    complaintMap.setView(
                        [latitude, longitude],
                        17
                    );

                    if (locationMarker) {

                        locationMarker.setLatLng(
                            [latitude, longitude]
                        );

                    } else {

                        locationMarker = L.marker(
                            [latitude, longitude]
                        ).addTo(complaintMap);
                    }

                    locationMarker
                        .bindPopup("GPS Tagged Complaint Location")
                        .openPopup();
                }

                if (locationStatus) {

                    locationStatus.textContent =
                        "GPS Tagged! Latitude: " +
                        latitude +
                        ", Longitude: " +
                        longitude;
                }

                alert("Location captured successfully!");

            },

            (error) => {

                if (locationStatus) {
                    locationStatus.textContent =
                        "GPS Error: " + error.message;
                }

                alert(
                    "Unable to get location. Please allow GPS access."
                );
            },

            {
                enableHighAccuracy: false,
                timeout: 15000,
                maximumAge: 0
            }
        );
    });
}


// ==========================================
// COMPLAINT SUBMISSION
// ==========================================

const complaintForm =
    document.getElementById("complaintForm");

if (complaintForm) {

    complaintForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const category =
                document.getElementById("category").value;

            const description =
                document.getElementById("description").value;

            try {

                const response = await fetch(
                    "http://127.0.0.1:8000/complaints",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            category: category,
                            description: description,
                            latitude: latitude,
                            longitude: longitude
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.detail || "Submission failed"
                    );
                }

                alert(
                    "Complaint submitted successfully!\n" +
                    "Complaint ID: " +
                    result.complaint_id
                );

                complaintForm.reset();

                // Reset captured location
                latitude = null;
                longitude = null;

                if (latitudeInput) {
                    latitudeInput.value = "";
                }

                if (longitudeInput) {
                    longitudeInput.value = "";
                }

                // Refresh analytics after submission
                loadCivicDashboard();

                // Refresh map hotspots
                loadComplaintHotspots();

            } catch (error) {

                alert("Error: " + error.message);
            }
        }
    );
}


// ==========================================
// COMPLAINT TRACKING
// ==========================================

const trackButton =
    document.getElementById("trackButton");

if (trackButton) {

    trackButton.addEventListener(
        "click",
        async () => {

            const complaintId =
                document
                .getElementById("trackComplaintId")
                .value.trim();

            const resultBox =
                document.getElementById("trackResult");

            if (!complaintId) {

                resultBox.innerText =
                    "Please enter your complaint ID.";

                return;
            }

            resultBox.innerText =
                "Checking complaint status...";

            try {

                const response = await fetch(
                    `http://127.0.0.1:8000/complaints/${encodeURIComponent(complaintId)}`
                );

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        data.detail || "Complaint not found."
                    );
                }

                resultBox.innerHTML = "";

                const details = [
                    ["Complaint ID", data.complaint_id],
                    ["Category", data.category],
                    ["Department", data.department],
                    ["Status", data.status],
                    ["Description", data.description]
                ];

                const heading = document.createElement("h3");
                heading.textContent = "Complaint Details";
                resultBox.appendChild(heading);

                details.forEach(([label, value]) => {

                    const paragraph =
                        document.createElement("p");

                    const strong =
                        document.createElement("b");

                    strong.textContent = label + ": ";

                    paragraph.appendChild(strong);

                    paragraph.appendChild(
                        document.createTextNode(value ?? "")
                    );

                    resultBox.appendChild(paragraph);
                });

            } catch (error) {

                resultBox.innerText = error.message;
            }
        }
    );
}


// ==========================================
// TELUGU VOICE GUIDE
// ==========================================

const guideButton =
    document.getElementById("guideButton");

const pauseGuideButton =
    document.getElementById("pauseGuideButton");

const resumeGuideButton =
    document.getElementById("resumeGuideButton");

const stopGuideButton =
    document.getElementById("stopGuideButton");

let guide = null;


// LISTEN TO GUIDE

if (guideButton) {

    guideButton.addEventListener("click", () => {

        speechSynthesis.cancel();

        guide = new SpeechSynthesisUtterance(

            "నగరవాణికి స్వాగతం. " +
            "ఫిర్యాదు చేయడానికి ముందుగా ఫిర్యాదు వర్గాన్ని ఎంచుకోండి. " +
            "తర్వాత మీ సమస్యను తెలుగులో మాట్లాడండి లేదా టైప్ చేయండి. " +
            "మీ ప్రాంతాన్ని తెలియజేయడానికి లొకేషన్ బటన్ నొక్కండి. " +
            "తర్వాత ఫిర్యాదు సబ్మిట్ బటన్ నొక్కండి. " +
            "మీ ఫిర్యాదు ఐడీని జాగ్రత్తగా ఉంచుకోండి. " +
            "దాని ద్వారా మీ ఫిర్యాదు స్థితిని తెలుసుకోవచ్చు. " +
            "ధన్యవాదాలు."
        );

        guide.lang = "te-IN";
        guide.rate = 0.85;

        speechSynthesis.speak(guide);
    });
}


// PAUSE GUIDE

if (pauseGuideButton) {

    pauseGuideButton.addEventListener("click", () => {

        speechSynthesis.pause();
    });
}


// RESUME GUIDE

if (resumeGuideButton) {

    resumeGuideButton.addEventListener("click", () => {

        speechSynthesis.resume();
    });
}


// STOP GUIDE

if (stopGuideButton) {

    stopGuideButton.addEventListener("click", () => {

        speechSynthesis.cancel();

        guide = null;
    });
}


// ==========================================
// COMPLAINT HOTSPOT MAP
// ==========================================

async function loadComplaintHotspots() {

    if (!complaintMap || typeof L === "undefined") {
        return;
    }

    try {

        const response = await fetch(
            "http://127.0.0.1:8000/complaints/hotspots"
        );

        if (!response.ok) {
            throw new Error("Hotspot API failed");
        }

        const data = await response.json();

        const groups = {};

        data.hotspots.forEach((complaint) => {

            if (
                complaint.latitude == null ||
                complaint.longitude == null
            ) {
                return;
            }

            const key =
                complaint.latitude.toFixed(3) +
                "," +
                complaint.longitude.toFixed(3);

            if (!groups[key]) {
                groups[key] = [];
            }

            groups[key].push(complaint);
        });


        Object.values(groups).forEach((complaints) => {

            const first = complaints[0];

            const count = complaints.length;

            let color = "green";

            if (count >= 5) {

                color = "red";

            } else if (count >= 3) {

                color = "orange";
            }


            const popupContent =
                complaints.map((c) => {

                    return `
                        <hr>
                        <b>Complaint ID:</b>
                        ${c.complaint_id}<br>

                        <b>Category:</b>
                        ${c.category}<br>

                        <b>Department:</b>
                        ${c.department}<br>

                        <b>Status:</b>
                        ${c.status}
                    `;

                }).join("");


            const hotspotIcon = L.divIcon({

                className: "hotspot-icon",

                html: `
                    <div style="
                        background:${color};
                        color:white;
                        width:35px;
                        height:35px;
                        border-radius:50%;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        font-weight:bold;
                        border:2px solid white;
                        box-shadow:0 0 5px black;
                    ">
                        ${count}
                    </div>
                `,

                iconSize: [35, 35],

                iconAnchor: [17, 17]
            });


            L.marker(
                [first.latitude, first.longitude],
                {
                    icon: hotspotIcon
                }
            )
            .addTo(complaintMap)

            .bindPopup(`
                <h3 style="color:${color}">
                    ${count} Complaints at this Location
                </h3>

                ${popupContent}
            `);
        });


        console.log(
            "Visual hotspots loaded:",
            data.total_location_complaints
        );

    } catch (error) {

        console.error(
            "Unable to load complaint hotspots:",
            error
        );
    }
}

loadComplaintHotspots();


// ==========================================
// CIVIC ANALYTICS DASHBOARD
// ==========================================

async function loadCivicDashboard() {

    try {

        const response = await fetch(
            "http://127.0.0.1:8000/complaints/analytics"
        );

        if (!response.ok) {
            throw new Error("Analytics API failed");
        }

        const data = await response.json();


        // TOTAL COMPLAINTS

        const total =
            document.getElementById("dashTotal");

        if (total) {
            total.textContent = data.total_complaints;
        }


        // HIGH PRIORITY COMPLAINTS

        const priority =
            document.getElementById("dashPriority");

        if (priority) {
            priority.textContent =
                data.high_priority_complaints;
        }


        // OLD DASHBOARD IDs, IF PRESENT

        const oldTotal =
            document.getElementById("totalComplaints");

        const oldPriority =
            document.getElementById("highPriority");

        if (oldTotal) {
            oldTotal.textContent =
                data.total_complaints;
        }

        if (oldPriority) {
            oldPriority.textContent =
                data.high_priority_complaints;
        }


        // DEPARTMENT WISE ANALYTICS

        const departments =
            document.getElementById("dashDepartments");

        if (departments) {

            departments.innerHTML =
                Object.entries(data.department_wise)

                .map(([name, count]) => {

                    return `
                        <p>
                            🏢 ${name}:
                            <b>${count}</b>
                        </p>
                    `;

                }).join("");
        }


        // CATEGORY WISE ANALYTICS

        const categories =
            document.getElementById("dashCategories");

        if (categories) {

            categories.innerHTML =
                Object.entries(data.category_wise)

                .map(([name, count]) => {

                    return `
                        <p>
                            📋 ${name}:
                            <b>${count}</b>
                        </p>
                    `;

                }).join("");
        }


        // OLD DASHBOARD IDS, IF PRESENT

        const oldDepartments =
            document.getElementById("departmentAnalytics");

        const oldCategories =
            document.getElementById("categoryAnalytics");

        if (oldDepartments) {

            oldDepartments.innerHTML =
                Object.entries(data.department_wise)

                .map(([name, count]) =>
                    `<p>${name}: <b>${count}</b></p>`
                ).join("");
        }

        if (oldCategories) {

            oldCategories.innerHTML =
                Object.entries(data.category_wise)

                .map(([name, count]) =>
                    `<p>${name}: <b>${count}</b></p>`
                ).join("");
        }


        // ======================================
        // DEPARTMENT BAR CHART
        // ======================================

        const departmentCanvas =
            document.getElementById("departmentChart");

        if (
            departmentCanvas &&
            typeof Chart !== "undefined"
        ) {

            if (departmentCanvas.chartInstance) {
                departmentCanvas.chartInstance.destroy();
            }

            departmentCanvas.chartInstance =
                new Chart(departmentCanvas, {

                    type: "bar",

                    data: {

                        labels:
                            Object.keys(data.department_wise),

                        datasets: [{

                            label: "Complaints",

                            data:
                                Object.values(data.department_wise),

                            backgroundColor: "#3b82f6",

                            borderRadius: 5
                        }]
                    },

                    options: {

                        responsive: true,

                        maintainAspectRatio: false,

                        plugins: {

                            legend: {
                                display: false
                            }
                        },

                        scales: {

                            y: {
                                beginAtZero: true
                            }
                        }
                    }
                });
        }


        // ======================================
        // CATEGORY DOUGHNUT CHART
        // ======================================

        const categoryCanvas =
            document.getElementById("categoryChart");

        if (
            categoryCanvas &&
            typeof Chart !== "undefined"
        ) {

            if (categoryCanvas.chartInstance) {
                categoryCanvas.chartInstance.destroy();
            }

            categoryCanvas.chartInstance =
                new Chart(categoryCanvas, {

                    type: "doughnut",

                    data: {

                        labels:
                            Object.keys(data.category_wise),

                        datasets: [{

                            data:
                                Object.values(data.category_wise),

                            backgroundColor: [
                                "#3b82f6",
                                "#10b981",
                                "#f59e0b",
                                "#ef4444",
                                "#8b5cf6",
                                "#06b6d4",
                                "#ec4899"
                            ],

                            borderWidth: 2,

                            borderColor: "#ffffff"
                        }]
                    },

                    options: {

                        responsive: true,

                        maintainAspectRatio: false,

                        plugins: {

                            legend: {

                                position: "bottom"
                            }
                        }
                    }
                });
        }


        console.log(
            "Nagaravaani AI Analytics loaded successfully"
        );

    } catch (error) {

        console.error(
            "Dashboard loading error:",
            error
        );
    }
}

loadCivicDashboard();
