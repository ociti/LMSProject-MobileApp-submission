
<?php
// Database connection settings
$host = "localhost";
$username = "root";
$password = "";
$database = "school_lms_db";

// Connect PHP to MySQL
$conn = new mysqli($host, $username, $password, $database);

// Check whether the connection worked
if ($conn->connect_error) {
    http_response_code(500);
    die("Database connection failed.");
}

// Set the character encoding
$conn->set_charset("utf8mb4");
?>
