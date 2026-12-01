<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
$admin = apiRequireAdmin($conn);
$data = apiReadJson();
$userId = filter_var($data["user_id"] ?? null, FILTER_VALIDATE_INT);
$isActive = filter_var($data["is_active"] ?? null, FILTER_VALIDATE_INT);
if (!$userId || !in_array($isActive, [0, 1], true)) {
    apiRespond(400, "A valid account and status are required.");
}
if ($userId === (int)$admin["user_id"]) {
    apiRespond(400, "You cannot deactivate your own administrator account.");
}
$accounts = apiFetchRows(
    $conn,
    "SELECT role FROM users WHERE user_id = ? LIMIT 1",
    "i",
    $userId
);
if (!$accounts) {
    apiRespond(404, "Account not found.");
}
if ($accounts[0]["role"] === "Administrator") {
    apiRespond(403, "Administrator accounts cannot be changed here.");
}
$stmt = apiStatement(
    $conn,
    "UPDATE users SET is_active = ? WHERE user_id = ? AND role <> 'Administrator'",
    "ii",
    [$isActive, $userId]
);
$changed = $stmt->affected_rows;
$stmt->close();
if ($changed < 1) {
    $requested = apiFetchRows(
        $conn,
        "SELECT is_active FROM users WHERE user_id = ? LIMIT 1",
        "i",
        $userId
    );
    if (!$requested || (int)$requested[0]["is_active"] !== $isActive) {
        apiRespond(409, "The account status could not be updated.");
    }
}
apiRespond(200, "Account status updated.", ["is_active" => $isActive]);
?>
