<?php
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

header("Content-Type: application/json; charset=utf-8");
require_once "db_connect.php";

function apiRespond($status, $message, $extra = []) {
    http_response_code($status);
    echo json_encode(array_merge([
        "success" => $status >= 200 && $status < 300,
        "message" => $message
    ], $extra));
    exit;
}

function apiFetchRows($conn, $sql, $types = null, $value = null) {
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        error_log("LMS API prepare error: " . $conn->error);
        apiRespond(500, "The LMS server could not complete the request.");
    }

    if ($types !== null) {
        $stmt->bind_param($types, $value);
    }

    if (!$stmt->execute()) {
        error_log("LMS API query error: " . $stmt->error);
        $stmt->close();
        apiRespond(500, "The LMS server could not complete the request.");
    }

    $result = $stmt->get_result();

    if (!$result) {
        error_log("LMS API result error: " . $stmt->error);
        $stmt->close();
        apiRespond(500, "The LMS server could not complete the request.");
    }

    $rows = $result->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    return $rows;
}

function apiStatement($conn, $sql, $types = null, $values = []) {
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        error_log("LMS API prepare error: " . $conn->error);
        apiRespond(500, "The LMS server could not complete the request.");
    }

    if ($types !== null) {
        if (strlen($types) !== count($values)) {
            $stmt->close();
            error_log("LMS API parameter count mismatch.");
            apiRespond(500, "The LMS server could not complete the request.");
        }

        $params = [$types];
        foreach (array_keys($values) as $index) {
            $params[] = &$values[$index];
        }

        if (!call_user_func_array([$stmt, "bind_param"], $params)) {
            error_log("LMS API bind error: " . $stmt->error);
            $stmt->close();
            apiRespond(500, "The LMS server could not complete the request.");
        }
    }

    if (!$stmt->execute()) {
        error_log("LMS API query error: " . $stmt->error);
        $stmt->close();
        apiRespond(500, "The LMS server could not complete the request.");
    }

    return $stmt;
}

function apiFetchRowsWithParams($conn, $sql, $types = null, $values = []) {
    $stmt = apiStatement($conn, $sql, $types, $values);
    $result = $stmt->get_result();

    if (!$result) {
        error_log("LMS API result error: " . $stmt->error);
        $stmt->close();
        apiRespond(500, "The LMS server could not complete the request.");
    }

    $rows = $result->fetch_all(MYSQLI_ASSOC);
    $stmt->close();
    return $rows;
}

function apiReadJson() {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!is_array($data)) {
        apiRespond(400, "The request body must be valid JSON.");
    }
    return $data;
}

function apiRequireUser($conn) {
    if (!isset($_SESSION["user_id"])) {
        apiRespond(401, "Please sign in again.");
    }

    $users = apiFetchRows(
        $conn,
        "SELECT user_id, role, linked_id
         FROM users
         WHERE user_id = ? AND is_active = 1
         LIMIT 1",
        "i",
        (int)$_SESSION["user_id"]
    );

    if (!$users) {
        apiRespond(401, "Please sign in again.");
    }

    return $users[0];
}

function apiRequireAdmin($conn) {
    $user = apiRequireUser($conn);
    if ($user["role"] !== "Administrator") {
        apiRespond(403, "Administrator access is required.");
    }
    return $user;
}

function apiRequireStudent($conn) {
    $user = apiRequireUser($conn);
    if ($user["role"] !== "Student" || (int)$user["linked_id"] < 1) {
        apiRespond(403, "A linked student account is required.");
    }
    return $user;
}

function apiRequireTeacher($conn) {
    $user = apiRequireUser($conn);
    if (!in_array($user["role"], ["Teacher", "Head Teacher", "Staff"], true) || (int)$user["linked_id"] < 1) {
        apiRespond(403, "Teaching staff access is required.");
    }
    $staff = apiFetchRows(
        $conn,
        "SELECT staff_id FROM staff
         WHERE staff_id = ? AND staff_type = 'Teaching' AND status = 'Active'
         LIMIT 1",
        "i",
        (int)$user["linked_id"]
    );
    if (!$staff) {
        apiRespond(403, "An active teaching staff profile is required.");
    }
    return $user;
}

function apiGetAccountProfile($conn, $userId) {
    $users = apiFetchRows(
        $conn,
        "SELECT user_id, username, full_name, role, linked_id
         FROM users WHERE user_id = ? LIMIT 1",
        "i",
        (int)$userId
    );
    if (!$users) {
        apiRespond(401, "Please sign in again.");
    }

    $user = $users[0];
    $user["user_id"] = (int)$user["user_id"];
    $user["id"] = $user["user_id"];
    $user["linked_id"] = $user["linked_id"] === null ? null : (int)$user["linked_id"];
    $profile = ["gender" => "", "date_of_birth" => "", "email" => "", "phone" => ""];

    if ($user["role"] === "Student" && $user["linked_id"]) {
        $rows = apiFetchRows(
            $conn,
            "SELECT date_of_birth, gender FROM students WHERE student_id = ? LIMIT 1",
            "i",
            $user["linked_id"]
        );
        if ($rows) {
            $profile = array_merge($profile, $rows[0]);
        }
    } elseif (in_array($user["role"], ["Teacher", "Head Teacher", "Staff"], true) && $user["linked_id"]) {
        $rows = apiFetchRows(
            $conn,
            "SELECT gender, email, phone FROM staff WHERE staff_id = ? LIMIT 1",
            "i",
            $user["linked_id"]
        );
        if ($rows) {
            $profile = array_merge($profile, $rows[0]);
        }
    }

    $user["profile"] = $profile;
    return $user;
}

function apiCanAccessCourse($conn, $user, $courseId) {
    if ($user["role"] === "Administrator") {
        return true;
    }

    $linkedId = (int)$user["linked_id"];
    $courseId = (int)$courseId;

    if ($linkedId < 1 || $courseId < 1) {
        return false;
    }

    if ($user["role"] === "Student") {
        $sql = "SELECT 1
                FROM course_enrolments
                WHERE student_id = ? AND course_id = $courseId
                  AND status IN ('Active', 'Completed')
                LIMIT 1";
    } elseif (in_array($user["role"], ["Teacher", "Head Teacher", "Staff"], true)) {
        $sql = "SELECT 1
                FROM courses
                WHERE teacher_id = ? AND course_id = $courseId
                LIMIT 1";
    } else {
        return false;
    }

    return count(apiFetchRows($conn, $sql, "i", $linkedId)) > 0;
}

function apiRequireForumAccess($conn, $user, $threadId) {
    $forums = apiFetchRows(
        $conn,
        "SELECT thread_id, course_id, is_closed
         FROM discussion_forums
         WHERE thread_id = ?
         LIMIT 1",
        "i",
        $threadId
    );

    if (!$forums) {
        apiRespond(404, "Discussion forum not found.");
    }

    if (!apiCanAccessCourse($conn, $user, $forums[0]["course_id"])) {
        apiRespond(403, "You cannot access this discussion forum.");
    }

    return $forums[0];
}
?>
