<?php
session_start();
header("Content-Type: application/json; charset=utf-8");

require_once "db_connect.php";

function respond($status, $message, $extra = []) {
    http_response_code($status);
    echo json_encode(array_merge([
        "success" => $status >= 200 && $status < 300,
        "message" => $message
    ], $extra));
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, "Only POST requests are allowed.");
}

$data = json_decode(file_get_contents("php://input"), true);

if (
    !is_array($data) ||
    !isset($data["username"], $data["password"]) ||
    !is_string($data["username"]) ||
    !is_string($data["password"])
) {
    respond(400, "Enter a username and password.");
}

$username = trim($data["username"]);
$password = $data["password"];

if ($username === "" || $password === "") {
    respond(400, "Enter a username and password.");
}

$stmt = $conn->prepare(
    "SELECT user_id, username, password_hash, full_name, role, linked_id, is_active
     FROM users
     WHERE username = ?
     LIMIT 1"
);

if (!$stmt) {
    error_log("LMS login prepare error: " . $conn->error);
    respond(500, "Login failed. Please try again.");
}

$stmt->bind_param("s", $username);

if (!$stmt->execute()) {
    error_log("LMS login query error: " . $stmt->error);
    $stmt->close();
    respond(500, "Login failed. Please try again.");
}

$result = $stmt->get_result();
$user = $result ? $result->fetch_assoc() : null;
$stmt->close();

if (
    !$user ||
    (int)$user["is_active"] !== 1 ||
    !password_verify($password, $user["password_hash"])
) {
    respond(401, "Invalid username or password.");
}

$update = $conn->prepare(
    "UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = ?"
);

if (!$update) {
    error_log("LMS login update prepare error: " . $conn->error);
    respond(500, "Login failed. Please try again.");
}

$update->bind_param("i", $user["user_id"]);

if (!$update->execute()) {
    error_log("LMS login update error: " . $update->error);
    $update->close();
    respond(500, "Login failed. Please try again.");
}

$update->close();

session_regenerate_id(true);
$_SESSION["user_id"] = (int)$user["user_id"];

respond(200, "Login successful.", [
    "user" => [
        "user_id" => (int)$user["user_id"],
        "username" => $user["username"],
        "full_name" => $user["full_name"],
        "role" => $user["role"],
        "linked_id" => $user["linked_id"] === null
            ? null
            : (int)$user["linked_id"]
    ]
]);
?>
