-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 29, 2026 at 07:23 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `school_lms_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `assignment_submissions`
--

CREATE TABLE `assignment_submissions` (
  `submission_id` bigint(20) NOT NULL,
  `assignment_id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `file_path` varchar(255) DEFAULT NULL,
  `submitted_at` datetime DEFAULT NULL,
  `score` decimal(5,2) DEFAULT NULL,
  `feedback` varchar(500) DEFAULT NULL,
  `status` enum('Pending','Submitted','Late','Marked') NOT NULL DEFAULT 'Pending',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attempt_answers`
--

CREATE TABLE `attempt_answers` (
  `answer_id` bigint(20) NOT NULL,
  `attempt_id` bigint(20) NOT NULL,
  `question_id` int(11) NOT NULL,
  `option_id` int(11) DEFAULT NULL,
  `text_answer` text DEFAULT NULL,
  `marks_awarded` decimal(5,2) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `attempt_answers`
--

INSERT INTO `attempt_answers` (`answer_id`, `attempt_id`, `question_id`, `option_id`, `text_answer`, `marks_awarded`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, NULL, 5.00, '2026-10-29 00:50:29', NULL),
(2, 1, 2, 7, NULL, 0.00, '2026-10-29 00:50:30', NULL),
(3, 1, 3, 10, NULL, 5.00, '2026-10-29 00:50:30', NULL),
(4, 1, 4, 15, NULL, 5.00, '2026-10-29 00:50:30', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `audit_log`
--

CREATE TABLE `audit_log` (
  `log_id` bigint(20) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `action` varchar(30) NOT NULL,
  `table_affected` varchar(60) NOT NULL,
  `record_id` varchar(40) DEFAULT NULL,
  `details` text DEFAULT NULL,
  `action_time` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `classes`
--

CREATE TABLE `classes` (
  `class_id` int(11) NOT NULL,
  `class_name` varchar(30) NOT NULL,
  `stream` varchar(20) DEFAULT NULL,
  `school_level` enum('Nursery','Primary','Secondary') NOT NULL,
  `class_teacher_id` int(11) DEFAULT NULL,
  `capacity` int(11) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `classes`
--

INSERT INTO `classes` (`class_id`, `class_name`, `stream`, `school_level`, `class_teacher_id`, `capacity`, `created_at`, `updated_at`) VALUES
(1, 'Senior 1', 'East', 'Secondary', 1, 40, '2026-10-28 15:27:48', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `course_id` int(11) NOT NULL,
  `course_code` varchar(20) NOT NULL,
  `course_title` varchar(120) NOT NULL,
  `subject_id` int(11) NOT NULL,
  `class_id` int(11) NOT NULL,
  `term_id` int(11) NOT NULL,
  `teacher_id` int(11) NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('Draft','Published','Archived') NOT NULL DEFAULT 'Draft',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`course_id`, `course_code`, `course_title`, `subject_id`, `class_id`, `term_id`, `teacher_id`, `description`, `status`, `created_at`, `updated_at`) VALUES
(1, 'S1-MATH-001', 'Senior 1 Mathematics', 1, 1, 1, 1, 'Mathematics learning materials and activities for Senior 1.', 'Published', '2026-10-28 15:34:17', NULL),
(2, 'S1-ENG-001', 'Senior 1 English Language', 2, 1, 1, 1, 'English language learning materials and activities for Senior 1.', 'Published', '2026-10-28 15:34:18', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `course_enrolments`
--

CREATE TABLE `course_enrolments` (
  `enrolment_id` bigint(20) NOT NULL,
  `course_id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `enrol_date` date NOT NULL,
  `progress_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `status` enum('Active','Completed','Dropped') NOT NULL DEFAULT 'Active',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `course_enrolments`
--

INSERT INTO `course_enrolments` (`enrolment_id`, `course_id`, `student_id`, `enrol_date`, `progress_percent`, `status`, `created_at`, `updated_at`) VALUES
(1, 2, 1, '2026-10-28', 0.00, 'Active', '2026-10-28 15:39:22', NULL),
(2, 1, 1, '2026-10-28', 0.00, 'Active', '2026-10-28 15:39:22', NULL),
(3, 2, 2, '2026-10-28', 0.00, 'Active', '2026-10-28 19:49:51', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `discussion_forums`
--

CREATE TABLE `discussion_forums` (
  `thread_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `title` varchar(120) NOT NULL,
  `opened_by_staff` int(11) DEFAULT NULL,
  `opened_on` date NOT NULL,
  `is_closed` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `discussion_forums`
--

INSERT INTO `discussion_forums` (`thread_id`, `course_id`, `title`, `opened_by_staff`, `opened_on`, `is_closed`, `created_at`, `updated_at`) VALUES
(1, 2, 'English Grammar Discussion', 1, '2026-10-29', 0, '2026-10-29 23:09:58', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `forum_posts`
--

CREATE TABLE `forum_posts` (
  `post_id` bigint(20) NOT NULL,
  `thread_id` int(11) NOT NULL,
  `student_id` int(11) DEFAULT NULL,
  `staff_id` int(11) DEFAULT NULL,
  `message` text NOT NULL,
  `posted_at` datetime NOT NULL DEFAULT current_timestamp(),
  `is_flagged` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `forum_posts`
--

INSERT INTO `forum_posts` (`post_id`, `thread_id`, `student_id`, `staff_id`, `message`, `posted_at`, `is_flagged`, `created_at`, `updated_at`) VALUES
(1, 1, 1, NULL, 'Hello everyone! What topics are we discussing in English grammar?', '2026-11-01 05:05:58', 0, '2026-11-01 05:05:58', NULL),
(2, 1, 2, NULL, 'yes bro we are discussing verbs', '2026-11-01 05:18:15', 0, '2026-11-01 05:18:15', NULL),
(3, 1, 2, NULL, 'hey what is happening here', '2026-11-01 07:43:19', 0, '2026-11-01 07:43:19', NULL),
(4, 1, 2, NULL, 'lets go bro', '2026-11-01 08:33:40', 0, '2026-11-01 08:33:40', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `online_assignments`
--

CREATE TABLE `online_assignments` (
  `assignment_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `title` varchar(120) NOT NULL,
  `instructions` text DEFAULT NULL,
  `due_date` datetime NOT NULL,
  `max_score` decimal(5,2) NOT NULL DEFAULT 100.00,
  `allow_late` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `online_assignments`
--

INSERT INTO `online_assignments` (`assignment_id`, `course_id`, `title`, `instructions`, `due_date`, `max_score`, `allow_late`, `created_at`, `updated_at`) VALUES
(1, 2, 'English Grammar Exercise', 'Answer questions on nouns, verbs, and sentence construction.', '2026-11-04 22:40:29', 100.00, 0, '2026-10-28 22:40:29', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `question_options`
--

CREATE TABLE `question_options` (
  `option_id` int(11) NOT NULL,
  `question_id` int(11) NOT NULL,
  `option_text` varchar(255) NOT NULL,
  `is_correct` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `question_options`
--

INSERT INTO `question_options` (`option_id`, `question_id`, `option_text`, `is_correct`, `created_at`, `updated_at`) VALUES
(1, 1, 'boy', 1, '2026-10-29 00:05:13', NULL),
(2, 1, 'runs', 0, '2026-10-29 00:05:13', NULL),
(3, 1, 'quickly', 0, '2026-10-29 00:05:13', NULL),
(4, 1, 'the', 0, '2026-10-29 00:05:13', NULL),
(5, 2, 'Mary', 0, '2026-10-29 00:05:13', NULL),
(6, 2, 'sings', 1, '2026-10-29 00:05:13', NULL),
(7, 2, 'beautifully', 0, '2026-10-29 00:05:13', NULL),
(8, 2, 'the', 0, '2026-10-29 00:05:13', NULL),
(9, 3, 'She go to school every day.', 0, '2026-10-29 00:05:13', NULL),
(10, 3, 'She goes to school every day.', 1, '2026-10-29 00:05:13', NULL),
(11, 3, 'She going to school every day.', 0, '2026-10-29 00:05:13', NULL),
(12, 3, 'She gone to school every day.', 0, '2026-10-29 00:05:13', NULL),
(13, 4, 'Childs', 0, '2026-10-29 00:05:13', NULL),
(14, 4, 'Childes', 0, '2026-10-29 00:05:13', NULL),
(15, 4, 'Children', 1, '2026-10-29 00:05:13', NULL),
(16, 4, 'Childrens', 0, '2026-10-29 00:05:13', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `quizzes`
--

CREATE TABLE `quizzes` (
  `quiz_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `topic_id` int(11) DEFAULT NULL,
  `title` varchar(120) NOT NULL,
  `open_time` datetime DEFAULT NULL,
  `close_time` datetime DEFAULT NULL,
  `duration_minutes` int(11) DEFAULT NULL,
  `total_marks` decimal(5,2) NOT NULL DEFAULT 100.00,
  `attempts_allowed` tinyint(4) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `quizzes`
--

INSERT INTO `quizzes` (`quiz_id`, `course_id`, `topic_id`, `title`, `open_time`, `close_time`, `duration_minutes`, `total_marks`, `attempts_allowed`, `created_at`, `updated_at`) VALUES
(1, 2, 1, 'English Grammar Quiz', '2026-10-28 22:51:19', '2026-11-04 22:51:19', 20, 20.00, 2, '2026-10-28 22:51:19', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `quiz_attempts`
--

CREATE TABLE `quiz_attempts` (
  `attempt_id` bigint(20) NOT NULL,
  `quiz_id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `attempt_no` tinyint(4) NOT NULL DEFAULT 1,
  `started_at` datetime NOT NULL,
  `submitted_at` datetime DEFAULT NULL,
  `score` decimal(5,2) DEFAULT NULL,
  `status` enum('In Progress','Submitted','Graded','Abandoned') NOT NULL DEFAULT 'In Progress',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `quiz_attempts`
--

INSERT INTO `quiz_attempts` (`attempt_id`, `quiz_id`, `student_id`, `attempt_no`, `started_at`, `submitted_at`, `score`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 2, 1, '2026-10-29 00:48:52', '2026-10-29 00:50:30', 15.00, 'Submitted', '2026-10-29 00:48:52', '2026-10-29 00:50:30'),
(2, 1, 2, 2, '2026-10-29 01:05:00', NULL, NULL, 'In Progress', '2026-10-29 01:05:00', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `quiz_questions`
--

CREATE TABLE `quiz_questions` (
  `question_id` int(11) NOT NULL,
  `quiz_id` int(11) NOT NULL,
  `question_text` text NOT NULL,
  `question_type` enum('Multiple Choice','True or False','Short Answer','Matching') NOT NULL,
  `marks` decimal(5,2) NOT NULL DEFAULT 1.00,
  `sequence_no` tinyint(4) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `quiz_questions`
--

INSERT INTO `quiz_questions` (`question_id`, `quiz_id`, `question_text`, `question_type`, `marks`, `sequence_no`, `created_at`, `updated_at`) VALUES
(1, 1, 'Which word is a noun in the sentence: The boy runs quickly?', 'Multiple Choice', 5.00, 1, '2026-10-29 00:04:45', NULL),
(2, 1, 'Which word is a verb in the sentence: Mary sings beautifully?', 'Multiple Choice', 5.00, 2, '2026-10-29 00:04:45', NULL),
(3, 1, 'Which sentence is grammatically correct?', 'Multiple Choice', 5.00, 3, '2026-10-29 00:04:45', NULL),
(4, 1, 'What is the plural of the word child?', 'Multiple Choice', 5.00, 4, '2026-10-29 00:04:45', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `resources`
--

CREATE TABLE `resources` (
  `resource_id` int(11) NOT NULL,
  `topic_id` int(11) NOT NULL,
  `title` varchar(120) NOT NULL,
  `resource_type` enum('Notes','Slides','Video','Audio','Link','Past Paper','Worksheet') NOT NULL,
  `file_path` varchar(255) DEFAULT NULL,
  `external_url` varchar(255) DEFAULT NULL,
  `file_size_kb` int(11) DEFAULT NULL,
  `uploaded_by` int(11) DEFAULT NULL,
  `upload_date` date NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `resources`
--

INSERT INTO `resources` (`resource_id`, `topic_id`, `title`, `resource_type`, `file_path`, `external_url`, `file_size_kb`, `uploaded_by`, `upload_date`, `created_at`, `updated_at`) VALUES
(1, 1, 'English Language Study Notes', 'Notes', NULL, 'https://www.britishcouncil.org/english', NULL, NULL, '2026-10-28', '2026-10-28 20:51:43', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `resource_access`
--

CREATE TABLE `resource_access` (
  `access_id` bigint(20) NOT NULL,
  `resource_id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `access_time` datetime NOT NULL DEFAULT current_timestamp(),
  `action` enum('View','Download') NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `staff`
--

CREATE TABLE `staff` (
  `staff_id` int(11) NOT NULL,
  `staff_no` varchar(20) NOT NULL,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `gender` enum('Male','Female') NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `staff_type` enum('Teaching','Non-Teaching','Administration') NOT NULL,
  `status` enum('Active','On Leave','Suspended','Exited') NOT NULL DEFAULT 'Active',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `staff`
--

INSERT INTO `staff` (`staff_id`, `staff_no`, `first_name`, `last_name`, `gender`, `phone`, `email`, `staff_type`, `status`, `created_at`, `updated_at`) VALUES
(1, 'TCH-001', 'Alex', 'Okello', 'Male', NULL, NULL, 'Teaching', 'Active', '2026-10-28 15:27:47', NULL),
(2, 'STF-2026-1B3B624A', 'lamine', 'yamal', 'Male', '0775918166', 'lamineyamal@gmail.com', 'Teaching', 'Active', '2026-11-09 23:23:36', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `student_id` int(11) NOT NULL,
  `admission_no` varchar(20) NOT NULL,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `date_of_birth` date NOT NULL,
  `gender` enum('Male','Female') NOT NULL,
  `school_level` enum('Nursery','Primary','Secondary') NOT NULL,
  `class_id` int(11) DEFAULT NULL,
  `status` enum('Active','Transferred','Graduated','Withdrawn') NOT NULL DEFAULT 'Active',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`student_id`, `admission_no`, `first_name`, `last_name`, `date_of_birth`, `gender`, `school_level`, `class_id`, `status`, `created_at`, `updated_at`) VALUES
(1, 'ADM-2026-1E145942', 'ociti', 'jacob', '2000-01-01', 'Male', 'Secondary', NULL, 'Active', '2026-10-22 21:54:04', NULL),
(2, 'ADM-2026-KFER3486', 'eden', 'hazard', '2000-01-01', 'Male', 'Secondary', NULL, 'Active', '2026-10-27 17:51:09', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `subjects`
--

CREATE TABLE `subjects` (
  `subject_id` int(11) NOT NULL,
  `subject_code` varchar(15) NOT NULL,
  `subject_name` varchar(60) NOT NULL,
  `school_level` enum('Nursery','Primary','Secondary') NOT NULL,
  `is_core` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `subjects`
--

INSERT INTO `subjects` (`subject_id`, `subject_code`, `subject_name`, `school_level`, `is_core`, `created_at`, `updated_at`) VALUES
(1, 'MATH-S', 'Mathematics', 'Secondary', 1, '2026-10-28 15:27:47', NULL),
(2, 'ENG-S', 'English Language', 'Secondary', 1, '2026-10-28 15:27:47', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `terms`
--

CREATE TABLE `terms` (
  `term_id` int(11) NOT NULL,
  `academic_year` varchar(9) NOT NULL,
  `term_name` enum('Term 1','Term 2','Term 3') NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `is_current` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `terms`
--

INSERT INTO `terms` (`term_id`, `academic_year`, `term_name`, `start_date`, `end_date`, `is_current`, `created_at`, `updated_at`) VALUES
(1, '2026', 'Term 1', '2026-02-02', '2026-05-01', 1, '2026-10-28 15:27:48', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `topics`
--

CREATE TABLE `topics` (
  `topic_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `topic_title` varchar(120) NOT NULL,
  `sequence_no` tinyint(4) NOT NULL,
  `objectives` varchar(500) DEFAULT NULL,
  `is_published` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `topics`
--

INSERT INTO `topics` (`topic_id`, `course_id`, `topic_title`, `sequence_no`, `objectives`, `is_published`, `created_at`, `updated_at`) VALUES
(1, 2, 'Introduction to English Language', 1, 'Understand the meaning, importance, and basic uses of the English language.', 1, '2026-10-28 20:46:22', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `role` enum('Administrator','Head Teacher','Teacher','Staff','Student','Content Moderator') NOT NULL,
  `linked_id` int(11) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `username`, `password_hash`, `full_name`, `role`, `linked_id`, `is_active`, `last_login`, `created_at`, `updated_at`) VALUES
(1, 'oboma_aflred', '$2y$10$Jux2aLmIR/Hn7RJySF3ryuCp8RvAglXF5ziCaq6R1gBPoMvEtxTsS', 'oboma alfred', 'Student', NULL, 1, NULL, '2026-10-21 17:00:58', NULL),
(2, 'ociti_jacob', '$2y$10$zzIaMHX7chn.Mtn0S90Wa.H2wMkzuU.qx1mjVWT.9cU5vEZeuADdy', 'ociti jacob', 'Student', 1, 1, NULL, '2026-10-22 21:54:04', NULL),
(3, 'eden_hazard', '$2y$10$s930FKimJb.AMzzgPwvFru9cvwajnzWDYWpMDCmPSbWLVY8baxerC', 'eden hazard', 'Student', 2, 1, '2026-11-27 23:17:04', '2026-10-27 17:51:09', NULL),
(4, 'leonel_messi', '$2y$10$vmpNcsRTm5pdkX4LCn1ro.qkaa94QLICc.BGbVTWSBHEDFYPr1b4W', 'leonel messi', 'Administrator', NULL, 1, '2026-11-27 00:04:50', '2026-11-02 15:41:18', NULL),
(5, 'lamine_yamal', '$2y$10$ElbJVI3/vEVTLJ2QjQd4lO6YkkG5R84q2EI3Y8tcuuk8C7FJNqGQq', 'lamine yamal', 'Teacher', 2, 1, '2026-11-27 00:02:41', '2026-11-09 23:23:37', NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `assignment_submissions`
--
ALTER TABLE `assignment_submissions`
  ADD PRIMARY KEY (`submission_id`),
  ADD KEY `fk_assignment_submissions_assignment_id` (`assignment_id`),
  ADD KEY `fk_assignment_submissions_student_id` (`student_id`);

--
-- Indexes for table `attempt_answers`
--
ALTER TABLE `attempt_answers`
  ADD PRIMARY KEY (`answer_id`),
  ADD KEY `fk_attempt_answers_attempt_id` (`attempt_id`),
  ADD KEY `fk_attempt_answers_question_id` (`question_id`),
  ADD KEY `fk_attempt_answers_option_id` (`option_id`);

--
-- Indexes for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `fk_audit_log_user_id` (`user_id`);

--
-- Indexes for table `classes`
--
ALTER TABLE `classes`
  ADD PRIMARY KEY (`class_id`),
  ADD KEY `fk_classes_class_teacher_id` (`class_teacher_id`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`course_id`),
  ADD UNIQUE KEY `course_code` (`course_code`),
  ADD KEY `fk_courses_subject_id` (`subject_id`),
  ADD KEY `fk_courses_class_id` (`class_id`),
  ADD KEY `fk_courses_term_id` (`term_id`),
  ADD KEY `fk_courses_teacher_id` (`teacher_id`);

--
-- Indexes for table `course_enrolments`
--
ALTER TABLE `course_enrolments`
  ADD PRIMARY KEY (`enrolment_id`),
  ADD KEY `fk_course_enrolments_course_id` (`course_id`),
  ADD KEY `fk_course_enrolments_student_id` (`student_id`);

--
-- Indexes for table `discussion_forums`
--
ALTER TABLE `discussion_forums`
  ADD PRIMARY KEY (`thread_id`),
  ADD KEY `fk_discussion_forums_course_id` (`course_id`),
  ADD KEY `fk_discussion_forums_opened_by_staff` (`opened_by_staff`);

--
-- Indexes for table `forum_posts`
--
ALTER TABLE `forum_posts`
  ADD PRIMARY KEY (`post_id`),
  ADD KEY `fk_forum_posts_thread_id` (`thread_id`),
  ADD KEY `fk_forum_posts_student_id` (`student_id`),
  ADD KEY `fk_forum_posts_staff_id` (`staff_id`);

--
-- Indexes for table `online_assignments`
--
ALTER TABLE `online_assignments`
  ADD PRIMARY KEY (`assignment_id`),
  ADD KEY `fk_online_assignments_course_id` (`course_id`);

--
-- Indexes for table `question_options`
--
ALTER TABLE `question_options`
  ADD PRIMARY KEY (`option_id`),
  ADD KEY `fk_question_options_question_id` (`question_id`);

--
-- Indexes for table `quizzes`
--
ALTER TABLE `quizzes`
  ADD PRIMARY KEY (`quiz_id`),
  ADD KEY `fk_quizzes_course_id` (`course_id`),
  ADD KEY `fk_quizzes_topic_id` (`topic_id`);

--
-- Indexes for table `quiz_attempts`
--
ALTER TABLE `quiz_attempts`
  ADD PRIMARY KEY (`attempt_id`),
  ADD KEY `fk_quiz_attempts_quiz_id` (`quiz_id`),
  ADD KEY `fk_quiz_attempts_student_id` (`student_id`);

--
-- Indexes for table `quiz_questions`
--
ALTER TABLE `quiz_questions`
  ADD PRIMARY KEY (`question_id`),
  ADD KEY `fk_quiz_questions_quiz_id` (`quiz_id`);

--
-- Indexes for table `resources`
--
ALTER TABLE `resources`
  ADD PRIMARY KEY (`resource_id`),
  ADD KEY `fk_resources_topic_id` (`topic_id`),
  ADD KEY `fk_resources_uploaded_by` (`uploaded_by`);

--
-- Indexes for table `resource_access`
--
ALTER TABLE `resource_access`
  ADD PRIMARY KEY (`access_id`),
  ADD KEY `fk_resource_access_resource_id` (`resource_id`),
  ADD KEY `fk_resource_access_student_id` (`student_id`);

--
-- Indexes for table `staff`
--
ALTER TABLE `staff`
  ADD PRIMARY KEY (`staff_id`),
  ADD UNIQUE KEY `staff_no` (`staff_no`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`student_id`),
  ADD UNIQUE KEY `admission_no` (`admission_no`),
  ADD KEY `fk_students_class_id` (`class_id`);

--
-- Indexes for table `subjects`
--
ALTER TABLE `subjects`
  ADD PRIMARY KEY (`subject_id`),
  ADD UNIQUE KEY `subject_code` (`subject_code`);

--
-- Indexes for table `terms`
--
ALTER TABLE `terms`
  ADD PRIMARY KEY (`term_id`);

--
-- Indexes for table `topics`
--
ALTER TABLE `topics`
  ADD PRIMARY KEY (`topic_id`),
  ADD KEY `fk_topics_course_id` (`course_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `assignment_submissions`
--
ALTER TABLE `assignment_submissions`
  MODIFY `submission_id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attempt_answers`
--
ALTER TABLE `attempt_answers`
  MODIFY `answer_id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `audit_log`
--
ALTER TABLE `audit_log`
  MODIFY `log_id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `classes`
--
ALTER TABLE `classes`
  MODIFY `class_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `courses`
--
ALTER TABLE `courses`
  MODIFY `course_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `course_enrolments`
--
ALTER TABLE `course_enrolments`
  MODIFY `enrolment_id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `discussion_forums`
--
ALTER TABLE `discussion_forums`
  MODIFY `thread_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `forum_posts`
--
ALTER TABLE `forum_posts`
  MODIFY `post_id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `online_assignments`
--
ALTER TABLE `online_assignments`
  MODIFY `assignment_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `question_options`
--
ALTER TABLE `question_options`
  MODIFY `option_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `quizzes`
--
ALTER TABLE `quizzes`
  MODIFY `quiz_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `quiz_attempts`
--
ALTER TABLE `quiz_attempts`
  MODIFY `attempt_id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `quiz_questions`
--
ALTER TABLE `quiz_questions`
  MODIFY `question_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `resources`
--
ALTER TABLE `resources`
  MODIFY `resource_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `resource_access`
--
ALTER TABLE `resource_access`
  MODIFY `access_id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `staff`
--
ALTER TABLE `staff`
  MODIFY `staff_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `students`
--
ALTER TABLE `students`
  MODIFY `student_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `subjects`
--
ALTER TABLE `subjects`
  MODIFY `subject_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `terms`
--
ALTER TABLE `terms`
  MODIFY `term_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `topics`
--
ALTER TABLE `topics`
  MODIFY `topic_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `assignment_submissions`
--
ALTER TABLE `assignment_submissions`
  ADD CONSTRAINT `fk_assignment_submissions_assignment_id` FOREIGN KEY (`assignment_id`) REFERENCES `online_assignments` (`assignment_id`),
  ADD CONSTRAINT `fk_assignment_submissions_student_id` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`);

--
-- Constraints for table `attempt_answers`
--
ALTER TABLE `attempt_answers`
  ADD CONSTRAINT `fk_attempt_answers_attempt_id` FOREIGN KEY (`attempt_id`) REFERENCES `quiz_attempts` (`attempt_id`),
  ADD CONSTRAINT `fk_attempt_answers_option_id` FOREIGN KEY (`option_id`) REFERENCES `question_options` (`option_id`),
  ADD CONSTRAINT `fk_attempt_answers_question_id` FOREIGN KEY (`question_id`) REFERENCES `quiz_questions` (`question_id`);

--
-- Constraints for table `audit_log`
--
ALTER TABLE `audit_log`
  ADD CONSTRAINT `fk_audit_log_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `classes`
--
ALTER TABLE `classes`
  ADD CONSTRAINT `fk_classes_class_teacher_id` FOREIGN KEY (`class_teacher_id`) REFERENCES `staff` (`staff_id`);

--
-- Constraints for table `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `fk_courses_class_id` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`),
  ADD CONSTRAINT `fk_courses_subject_id` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`subject_id`),
  ADD CONSTRAINT `fk_courses_teacher_id` FOREIGN KEY (`teacher_id`) REFERENCES `staff` (`staff_id`),
  ADD CONSTRAINT `fk_courses_term_id` FOREIGN KEY (`term_id`) REFERENCES `terms` (`term_id`);

--
-- Constraints for table `course_enrolments`
--
ALTER TABLE `course_enrolments`
  ADD CONSTRAINT `fk_course_enrolments_course_id` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`),
  ADD CONSTRAINT `fk_course_enrolments_student_id` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`);

--
-- Constraints for table `discussion_forums`
--
ALTER TABLE `discussion_forums`
  ADD CONSTRAINT `fk_discussion_forums_course_id` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`),
  ADD CONSTRAINT `fk_discussion_forums_opened_by_staff` FOREIGN KEY (`opened_by_staff`) REFERENCES `staff` (`staff_id`);

--
-- Constraints for table `forum_posts`
--
ALTER TABLE `forum_posts`
  ADD CONSTRAINT `fk_forum_posts_staff_id` FOREIGN KEY (`staff_id`) REFERENCES `staff` (`staff_id`),
  ADD CONSTRAINT `fk_forum_posts_student_id` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`),
  ADD CONSTRAINT `fk_forum_posts_thread_id` FOREIGN KEY (`thread_id`) REFERENCES `discussion_forums` (`thread_id`);

--
-- Constraints for table `online_assignments`
--
ALTER TABLE `online_assignments`
  ADD CONSTRAINT `fk_online_assignments_course_id` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`);

--
-- Constraints for table `question_options`
--
ALTER TABLE `question_options`
  ADD CONSTRAINT `fk_question_options_question_id` FOREIGN KEY (`question_id`) REFERENCES `quiz_questions` (`question_id`);

--
-- Constraints for table `quizzes`
--
ALTER TABLE `quizzes`
  ADD CONSTRAINT `fk_quizzes_course_id` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`),
  ADD CONSTRAINT `fk_quizzes_topic_id` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`topic_id`);

--
-- Constraints for table `quiz_attempts`
--
ALTER TABLE `quiz_attempts`
  ADD CONSTRAINT `fk_quiz_attempts_quiz_id` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`quiz_id`),
  ADD CONSTRAINT `fk_quiz_attempts_student_id` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`);

--
-- Constraints for table `quiz_questions`
--
ALTER TABLE `quiz_questions`
  ADD CONSTRAINT `fk_quiz_questions_quiz_id` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`quiz_id`);

--
-- Constraints for table `resources`
--
ALTER TABLE `resources`
  ADD CONSTRAINT `fk_resources_topic_id` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`topic_id`),
  ADD CONSTRAINT `fk_resources_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `staff` (`staff_id`);

--
-- Constraints for table `resource_access`
--
ALTER TABLE `resource_access`
  ADD CONSTRAINT `fk_resource_access_resource_id` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`),
  ADD CONSTRAINT `fk_resource_access_student_id` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`);

--
-- Constraints for table `students`
--
ALTER TABLE `students`
  ADD CONSTRAINT `fk_students_class_id` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`);

--
-- Constraints for table `topics`
--
ALTER TABLE `topics`
  ADD CONSTRAINT `fk_topics_course_id` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
