<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
apiRequireAdmin($conn);
$data = apiReadJson();
$enrolmentId = filter_var($data["enrolment_id"] ?? null, FILTER_VALIDATE_INT);
if (!$enrolmentId) {
    apiRespond(400, "A valid enrolment is required.");
}
$stmt = apiStatement(
    $conn,
    "UPDATE course_enrolments SET status = 'Dropped'
     WHERE enrolment_id = ? AND status = 'Active'",
    "i",
    [$enrolmentId]
);
$changed = $stmt->affected_rows;
$stmt->close();
if ($changed < 1) {
    apiRespond(409, "This enrolment is no longer active.");
}
apiRespond(200, "Student de-enrolled.");
?>
