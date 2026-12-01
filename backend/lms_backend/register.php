
<?php
header("Content-Type: application/json");

require_once "db_connect.php";

function respond($status, $message, $extra = []) {
    http_response_code($status);
    echo json_encode(array_merge([
        "success" => false,
        "message" => $message
    ], $extra));
    exit;
}

// Accept POST requests only
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, "Only POST requests are allowed.");
}

// Read JSON sent by the registration form
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    respond(400, "Invalid registration data.");
}

$full_name = trim($data["full_name"] ?? "");
$username = trim($data["username"] ?? "");
$password = $data["password"] ?? "";
$date_of_birth = trim($data["date_of_birth"] ?? "");
$gender = $data["gender"] ?? "";
$school_level = $data["school_level"] ?? "";

// Split full name into first name and last name
$name_parts = preg_split('/\s+/', $full_name, 2);

if (
    count($name_parts) !== 2 ||
    $name_parts[0] === "" ||
    $name_parts[1] === ""
) {
    respond(400, "Enter both first name and last name.");
}

$first_name = $name_parts[0];
$last_name = $name_parts[1];

// Validate required fields
if (
    $username === "" ||
    $password === "" ||
    $date_of_birth === "" ||
    $gender === "" ||
    $school_level === ""
) {
    respond(400, "Please fill in all registration fields.");
}

if (strlen($username) > 50 || strlen($username) < 3) {
    respond(400, "Username must be between 3 and 50 characters.");
}

if (strlen($password) < 8) {
    respond(400, "Password must be at least 8 characters.");
}

if (strlen($first_name) > 50 || strlen($last_name) > 50) {
    respond(400, "First and last names must be at most 50 characters each.");
}

if (!in_array($gender, ["Male", "Female"], true)) {
    respond(400, "Please select a valid gender.");
}

if (!in_array(
    $school_level,
    ["Nursery", "Primary", "Secondary"],
    true
)) {
    respond(400, "Please select a valid school level.");
}

// Validate date format and reject future dates
$date = DateTime::createFromFormat("!Y-m-d", $date_of_birth);
$today = new DateTime("today");

if (
    !$date ||
    $date->format("Y-m-d") !== $date_of_birth ||
    $date > $today
) {
    respond(400, "Enter a valid date of birth.");
}

// Check for an existing username
$stmt = $conn->prepare(
    "SELECT user_id FROM users WHERE username = ?"
);
$stmt->bind_param("s", $username);
$stmt->execute();
$stmt->store_result();

if ($stmt->num_rows > 0) {
    $stmt->close();
    respond(409, "That username is already taken.");
}
$stmt->close();

// Generate an admission number and check it
// against existing student records.
$admission_no = null;

for ($attempt = 0; $attempt < 5; $attempt++) {
    $candidate = "ADM-" . date("Y") . "-" .
        strtoupper(bin2hex(random_bytes(4)));

    $check = $conn->prepare(
        "SELECT student_id FROM students WHERE admission_no = ?"
    );
    $check->bind_param("s", $candidate);
    $check->execute();
    $check->store_result();

    $exists = $check->num_rows > 0;
    $check->close();

    if (!$exists) {
        $admission_no = $candidate;
        break;
    }
}

if ($admission_no === null) {
    respond(500, "Could not generate an admission number. Please try again.");
}

// Create both records as one transaction
$conn->begin_transaction();

try {
    $password_hash = password_hash($password, PASSWORD_DEFAULT);
    $role = "Student";

    // Create the login account
    $stmt = $conn->prepare(
        "INSERT INTO users
        (username, password_hash, full_name, role)
        VALUES (?, ?, ?, ?)"
    );

    $stmt->bind_param(
        "ssss",
        $username,
        $password_hash,
        $full_name,
        $role
    );
    $stmt->execute();

    $user_id = $conn->insert_id;
    $stmt->close();

    // Create the student record
    $stmt = $conn->prepare(
        "INSERT INTO students
        (admission_no, first_name, last_name,
         date_of_birth, gender, school_level)
        VALUES (?, ?, ?, ?, ?, ?)"
    );

    $stmt->bind_param(
        "ssssss",
        $admission_no,
        $first_name,
        $last_name,
        $date_of_birth,
        $gender,
        $school_level
    );
    $stmt->execute();

    $student_id = $conn->insert_id;
    $stmt->close();

    // Link the account to its student record
    $stmt = $conn->prepare(
        "UPDATE users SET linked_id = ? WHERE user_id = ?"
    );

    $stmt->bind_param("ii", $student_id, $user_id);
    $stmt->execute();
    $stmt->close();

    // Save all changes together
    $conn->commit();

    echo json_encode([
        "success" => true,
        "message" => "Student registered successfully.",
        "admission_no" => $admission_no
    ]);

} catch (Throwable $e) {
    $conn->rollback();

    error_log("LMS registration error: " . $e->getMessage());

    respond(500, "Registration failed. Please try again.");
}

$conn->close();
?>
