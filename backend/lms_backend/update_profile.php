<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}

$user = apiRequireUser($conn);
$data = apiReadJson();
$fullName = trim((string)($data["full_name"] ?? ""));
$username = trim((string)($data["username"] ?? ""));

if (in_array($user["role"], ["Student", "Teacher", "Head Teacher", "Staff"], true) &&
    (int)$user["linked_id"] < 1) {
    apiRespond(403, "This account must be linked to a school profile before it can be updated.");
}

if ($fullName === "" || strlen($fullName) > 100 || !preg_match('/^[A-Za-z0-9._-]{3,50}$/', $username)) {
    apiRespond(400, "Enter a full name and a valid username (3-50 letters, numbers, dots, underscores or hyphens).");
}

$duplicates = apiFetchRowsWithParams(
    $conn,
    "SELECT user_id FROM users WHERE username = ? AND user_id <> ? LIMIT 1",
    "si",
    [$username, (int)$user["user_id"]]
);
if ($duplicates) {
    apiRespond(409, "That username is already in use.");
}

$parts = preg_split('/\s+/', $fullName, 2);
$firstName = $parts[0];
$lastName = $parts[1] ?? "";
$conn->begin_transaction();

apiStatement(
    $conn,
    "UPDATE users SET username = ?, full_name = ? WHERE user_id = ?",
    "ssi",
    [$username, $fullName, (int)$user["user_id"]]
);

if ($user["role"] === "Student") {
    $dob = trim((string)($data["date_of_birth"] ?? ""));
    $gender = (string)($data["gender"] ?? "");
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $dob, $dobParts) ||
        !checkdate((int)$dobParts[2], (int)$dobParts[3], (int)$dobParts[1]) ||
        !in_array($gender, ["Male", "Female"], true)) {
        $conn->rollback();
        apiRespond(400, "Enter a valid date of birth and gender.");
    }

    apiStatement(
        $conn,
        "UPDATE students SET first_name = ?, last_name = ?, date_of_birth = ?, gender = ?
         WHERE student_id = ?",
        "ssssi",
        [$firstName, $lastName, $dob, $gender, (int)$user["linked_id"]]
    );
} elseif (in_array($user["role"], ["Teacher", "Head Teacher", "Staff"], true)) {
    $gender = (string)($data["gender"] ?? "");
    $email = trim((string)($data["email"] ?? ""));
    $phone = trim((string)($data["phone"] ?? ""));
    if (!in_array($gender, ["Male", "Female"], true) || strlen($email) > 100 || strlen($phone) > 20 ||
        ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL))) {
        $conn->rollback();
        apiRespond(400, "Enter a valid gender, email, and phone number.");
    }
    if ($email !== "") {
        $emailRows = apiFetchRowsWithParams(
            $conn,
            "SELECT staff_id FROM staff WHERE email = ? AND staff_id <> ? LIMIT 1",
            "si",
            [$email, (int)$user["linked_id"]]
        );
        if ($emailRows) {
            $conn->rollback();
            apiRespond(409, "That email address is already in use.");
        }
    }

    apiStatement(
        $conn,
        "UPDATE staff SET first_name = ?, last_name = ?, gender = ?, email = ?, phone = ?
         WHERE staff_id = ?",
        "sssssi",
        [$firstName, $lastName, $gender, $email === "" ? null : $email, $phone === "" ? null : $phone, (int)$user["linked_id"]]
    );
}

$conn->commit();
apiRespond(200, "Account details updated.", [
    "user" => apiGetAccountProfile($conn, $user["user_id"])
]);
?>
