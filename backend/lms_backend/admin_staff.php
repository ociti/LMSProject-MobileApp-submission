<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}
apiRequireAdmin($conn);

$staff = apiFetchRows(
    $conn,
    "SELECT s.staff_id, s.staff_no, s.first_name, s.last_name, s.gender, s.phone,
            s.email, s.staff_type, s.status AS staff_status,
            u.user_id, u.username, u.role AS account_role, u.is_active AS account_is_active
     FROM staff s
     LEFT JOIN users u ON u.linked_id = s.staff_id
       AND u.role IN ('Teacher', 'Head Teacher', 'Staff')
     ORDER BY s.last_name, s.first_name, s.staff_id"
);
foreach ($staff as &$member) {
    $member["staff_id"] = (int)$member["staff_id"];
    $member["user_id"] = $member["user_id"] === null ? null : (int)$member["user_id"];
    $member["account_is_active"] = $member["account_is_active"] === null ? 0 : (int)$member["account_is_active"];
}
unset($member);
apiRespond(200, "Staff loaded.", ["staff" => $staff]);
?>
