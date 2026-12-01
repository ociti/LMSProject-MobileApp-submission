<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
apiRequireAdmin($conn);
$data = apiReadJson();
$fullName = trim((string)($data["full_name"] ?? ""));
$username = trim((string)($data["username"] ?? ""));
$password = (string)($data["password"] ?? "");
$gender = (string)($data["gender"] ?? "");
$staffType = (string)($data["staff_type"] ?? "");
$role = (string)($data["account_role"] ?? "");
$email = trim((string)($data["email"] ?? ""));
$phone = trim((string)($data["phone"] ?? ""));

if ($fullName === "" || strlen($fullName) > 100 ||
    !preg_match('/^[A-Za-z0-9._-]{3,50}$/', $username) ||
    strlen($password) < 8 || strlen($password) > 200 ||
    !in_array($gender, ["Male", "Female"], true) ||
    !in_array($staffType, ["Teaching", "Non-Teaching", "Administration"], true) ||
    !in_array($role, ["Teacher", "Head Teacher", "Staff"], true) ||
    ($staffType === "Teaching" && !in_array($role, ["Teacher", "Head Teacher"], true)) ||
    ($staffType !== "Teaching" && $role !== "Staff") ||
    strlen($phone) > 20 || strlen($email) > 100 ||
    ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL))) {
    apiRespond(400, "Complete the staff details with a valid role, username, password, gender, email, and phone.");
}

$duplicates = apiFetchRowsWithParams(
    $conn,
    "SELECT user_id FROM users WHERE username = ? LIMIT 1",
    "s",
    [$username]
);
if ($duplicates) {
    apiRespond(409, "That username is already in use.");
}
if ($email !== "" && apiFetchRowsWithParams($conn, "SELECT staff_id FROM staff WHERE email = ? LIMIT 1", "s", [$email])) {
    apiRespond(409, "That email address is already in use.");
}

$parts = preg_split('/\s+/', $fullName, 2);
$firstName = $parts[0];
$lastName = $parts[1] ?? "";
$staffNo = "STF" . date("ymdHis") . random_int(100, 999);
$staffNoRows = apiFetchRowsWithParams($conn, "SELECT staff_id FROM staff WHERE staff_no = ? LIMIT 1", "s", [$staffNo]);
if ($staffNoRows) {
    apiRespond(503, "A staff number could not be generated. Please try again.");
}

$conn->begin_transaction();
$staffStmt = apiStatement(
    $conn,
    "INSERT INTO staff (staff_no, first_name, last_name, gender, phone, email, staff_type, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')",
    "sssssss",
    [$staffNo, $firstName, $lastName, $gender, $phone === "" ? null : $phone, $email === "" ? null : $email, $staffType]
);
$staffId = (int)$staffStmt->insert_id;
$staffStmt->close();
$passwordHash = password_hash($password, PASSWORD_DEFAULT);
$userStmt = apiStatement(
    $conn,
    "INSERT INTO users (username, password_hash, full_name, role, linked_id, is_active)
     VALUES (?, ?, ?, ?, ?, 1)",
    "ssssi",
    [$username, $passwordHash, $fullName, $role, $staffId]
);
$userId = (int)$userStmt->insert_id;
$userStmt->close();
$conn->commit();

apiRespond(201, "Staff account created.", [
    "staff" => [
        "staff_id" => $staffId,
        "staff_no" => $staffNo,
        "first_name" => $firstName,
        "last_name" => $lastName,
        "gender" => $gender,
        "phone" => $phone,
        "email" => $email,
        "staff_type" => $staffType,
        "user_id" => $userId,
        "username" => $username,
        "account_role" => $role,
        "account_is_active" => 1
    ]
]);
?>
