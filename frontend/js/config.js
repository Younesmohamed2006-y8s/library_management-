/**
 * config.js
 * Central configuration for the Library Management System frontend.
 *
 * Change API_BASE_URL here if the Spring Boot backend runs on a
 * different host or port. This is the only place that hardcodes
 * the backend address.
 */
window.APP_CONFIG = {
    // Port 8082: port 8080 is occupied by a Windows system service on this
    // machine. Change back to 8080 if the backend runs on its default port.
    API_BASE_URL: "http://localhost:8082/api/v1"
};
