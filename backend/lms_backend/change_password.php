<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}

$user = apiRequireUser($conn);
$data = apiReadJson();
$currentPassword = (string)($data["current_password"] ?? "");
$newPassword = (string)($data["new_password"] ?? "");

if ($currentPassword === "" || strlen($newPassword) < 8 || strlen($newPassword) > 200) {
    apiRespond(400, "Enter your current password and a new password of at least 8 characters.");
}

$rows = apiFetchRows(
    $conn,
    "SELECT password_hash FROM users WHERE user_id = ? LIMIT 1",
    "i",
    (int)$user["user_id"]
);
if (!$rows || !password_verify($currentPassword, $rows[0]["password_hash"])) {
    apiRespond(401, "The current password is incorrect.");
}

$hash = password_hash($newPassword, PASSWORD_DEFAULT);
apiStatement(
    $conn,
    "UPDATE users SET password_hash = ? WHERE user_id = ?",
    "si",
    [$hash, (int)$user["user_id"]]
);
apiRespond(200, "Password changed successfully.");
?>
